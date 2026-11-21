import {
	IExecuteSingleFunctions,
	IHttpRequestMethods,
	INodeExecutionData,
	INodeProperties,
	INodePropertyOptions,
	NodeOperationError,
} from 'n8n-workflow';
import { idListExpr } from './expressions';

/**
 * Immich's bulk endpoints answer HTTP 200 with one `{ id | assetId, success, error }`
 * Per-ID result per ID, so a request where every ID failed still looks
 * successful. This turns failed results into a node error. `duplicate` (the ID
 * was already there) counts as success, which keeps re-runs idempotent.
 *
 * Internal on purpose: Bulk ID operations get it from `bulkIdOperations`, so
 * no Bulk ID operation can be built without it.
 */
async function assertBulkSuccess(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const failures = items
		.map((item) => item.json)
		.filter((result) => result.success === false && result.error !== 'duplicate');

	if (failures.length > 0) {
		const details = failures.map((result) => {
			const id = String(result.id ?? result.assetId ?? 'unknown');
			const reason = String(result.error ?? 'unknown');
			return result.errorMessage ? `${id}: ${reason} (${String(result.errorMessage)})` : `${id}: ${reason}`;
		});
		throw new NodeOperationError(this.getNode(), `${failures.length} of ${items.length} IDs failed`, {
			description: details.join('\n'),
		});
	}

	return items;
}

/** One Bulk ID operation: what the user sees in the Operation dropdown, and where it sends the IDs. */
export interface BulkIdOperationSpec {
	name: string;
	action: string;
	description?: string;
	method: IHttpRequestMethods;
	/** Routing URL expression, e.g. `=/albums/{{$parameter["albumId"]}}/assets` */
	url: string;
}

/** The ID-list field shared by a Resource's Bulk ID operations. */
export interface BulkIdFieldSpec {
	name: string;
	displayName: string;
	description: string;
}

export interface BulkIdOperationsSpec<Value extends string> {
	resource: string;
	/** JSON body key Immich expects the ID list under. */
	bodyKey: 'ids' | 'assetIds';
	field: BulkIdFieldSpec;
	/** Keyed by operation value; the field is shown for these operations, in this order. */
	operations: Record<Value, BulkIdOperationSpec>;
}

/**
 * Builds a Resource's Bulk ID operations and the ID-list field they share.
 * Every operation sends the field as a trimmed ID list (comma string or array)
 * and fails when Immich reports a failed Per-ID result.
 *
 * Returns the pieces rather than a block, so the caller keeps its own
 * dropdown and field order: place `{ ...operations.<value> }` in the Operation
 * options and `field` in the properties. Keep the spread: the n8n lint rules
 * read Operation options as object literals and crash on a bare reference.
 */
export function bulkIdOperations<Value extends string>(
	spec: BulkIdOperationsSpec<Value>,
): { operations: Record<Value, INodePropertyOptions>; field: INodeProperties } {
	const values = Object.keys(spec.operations) as Value[];

	const operations = {} as Record<Value, INodePropertyOptions>;
	for (const value of values) {
		const { name, action, description, method, url } = spec.operations[value];
		operations[value] = {
			name,
			value,
			action,
			...(description !== undefined && { description }),
			routing: {
				request: {
					method,
					url,
					body: { [spec.bodyKey]: idListExpr(spec.field.name) },
				},
				output: {
					postReceive: [assertBulkSuccess],
				},
			},
		};
	}

	const field: INodeProperties = {
		displayName: spec.field.displayName,
		name: spec.field.name,
		type: 'string',
		default: '',
		required: true,
		description: spec.field.description,
		displayOptions: { show: { resource: [spec.resource], operation: values } },
	};

	return { operations, field };
}
