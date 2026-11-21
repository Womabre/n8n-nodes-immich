import type {
	IExecuteSingleFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	PostReceiveAction,
} from 'n8n-workflow';
import { describe, expect, it } from 'vitest';
import { bulkIdOperations } from '../bulk';
import { idListExpr } from '../expressions';

const built = bulkIdOperations({
	resource: 'widget',
	bodyKey: 'assetIds',
	field: { name: 'widgetIds', displayName: 'Widget IDs', description: 'Comma-separated list of widget IDs' },
	operations: {
		attach: { name: 'Attach', action: 'Attach widgets', description: 'Attach them', method: 'PUT', url: '=/w/1' },
		detach: { name: 'Detach', action: 'Detach widgets', method: 'DELETE', url: '=/w/2' },
	},
});

type PostReceiveHook = (
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
) => Promise<INodeExecutionData[]>;

const hooksOf = (operation: INodePropertyOptions) =>
	(operation.routing?.output?.postReceive ?? []) as Array<PostReceiveAction | PostReceiveHook>;

const perIdCheck = hooksOf(built.operations.attach)[0] as PostReceiveHook;
const context = { getNode: () => ({ name: 'Immich' }) } as unknown as IExecuteSingleFunctions;
const items = (...results: object[]): INodeExecutionData[] => results.map((json) => ({ json: json as never }));

describe('bulkIdOperations', () => {
	it('gives every operation the Per-ID result check, and nothing else after the response', () => {
		for (const operation of Object.values(built.operations)) {
			expect(hooksOf(operation)).toEqual([perIdCheck]);
		}
	});

	it('sends the shared field as an ID list under the body key, to each operation URL', () => {
		expect(built.operations.attach.routing?.request).toEqual({
			method: 'PUT',
			url: '=/w/1',
			body: { assetIds: idListExpr('widgetIds') },
		});
		expect(built.operations.detach.routing?.request).toMatchObject({ method: 'DELETE', url: '=/w/2' });
	});

	it('keeps operation values and leaves description out when none is given', () => {
		expect(built.operations.attach).toMatchObject({ value: 'attach', description: 'Attach them' });
		expect(built.operations.detach).not.toHaveProperty('description');
	});

	it('shows one required string field for exactly its operations, in order', () => {
		expect(built.field).toEqual({
			displayName: 'Widget IDs',
			name: 'widgetIds',
			type: 'string',
			default: '',
			required: true,
			description: 'Comma-separated list of widget IDs',
			displayOptions: { show: { resource: ['widget'], operation: ['attach', 'detach'] } },
		});
	});
});

describe('Per-ID result check', () => {
	it('passes items through when every ID succeeded', async () => {
		const input = items({ id: 'a', success: true }, { id: 'b', success: true });
		await expect(perIdCheck.call(context, input)).resolves.toBe(input);
	});

	it('treats duplicate as success so re-runs stay idempotent', async () => {
		const input = items({ id: 'a', success: false, error: 'duplicate' });
		await expect(perIdCheck.call(context, input)).resolves.toBe(input);
	});

	it('throws naming every failed ID and reason, for both id and assetId shapes', async () => {
		const input = items(
			{ id: 'a', success: true },
			{ id: 'b', success: false, error: 'no_permission' },
			{ assetId: 'c', success: false, error: 'not_found' },
		);
		const error = await perIdCheck.call(context, input).catch((e: unknown) => e);
		expect(error).toMatchObject({ message: '2 of 3 IDs failed' });
		expect((error as { description: string }).description).toBe('b: no_permission\nc: not_found');
	});
});
