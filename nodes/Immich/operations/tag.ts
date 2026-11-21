import { INodeProperties } from 'n8n-workflow';
import { resourceLocatorModes } from '../parameters/shared-parameters';
import { bulkIdOperations } from '../utils/bulk';
import { optionalExpr } from '../utils/expressions';

const bulk = bulkIdOperations({
	resource: 'tag',
	bodyKey: 'ids',
	field: { name: 'assetIds', displayName: 'Asset IDs', description: 'Comma-separated list of asset IDs' },
	operations: {
		tagAssets: {
			name: 'Tag Assets',
			action: 'Tag assets',
			description: 'Apply this tag to one or more assets',
			method: 'PUT',
			url: '=/tags/{{$parameter["tagId"]}}/assets',
		},
		untagAssets: {
			name: 'Untag Assets',
			action: 'Untag assets',
			description: 'Remove this tag from one or more assets',
			method: 'DELETE',
			url: '=/tags/{{$parameter["tagId"]}}/assets',
		},
	},
});

export const operations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['tag'],
			},
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a tag',
				routing: {
					request: {
						method: 'POST',
						url: '/tags',
						body: {
							name: '={{$parameter["name"]}}',
							color: optionalExpr('additionalFields.color'),
							parentId: optionalExpr('additionalFields.parentId'),
						},
					},
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a tag',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/tags/{{$parameter["tagId"]}}',
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a tag',
				routing: {
					request: {
						method: 'GET',
						url: '=/tags/{{$parameter["tagId"]}}',
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many tags',
				routing: {
					request: {
						method: 'GET',
						url: '/tags',
					},
				},
			},
			{ ...bulk.operations.tagAssets },
			{ ...bulk.operations.untagAssets },
		],
		default: 'create',
	},

	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		required: true,
		displayOptions: { show: { resource: ['tag'], operation: ['create'] } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { resource: ['tag'], operation: ['create'] } },
		options: [
			{ displayName: 'Color', name: 'color', type: 'color', default: '' },
			{ displayName: 'Parent Tag ID', name: 'parentId', type: 'string', default: '' },
		],
	},

	{
		displayName: 'Tag',
		name: 'tagId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		description: 'The tag to use. Select one from the list, or provide the tag ID directly.',
		modes: resourceLocatorModes('searchTags', 'e.g. 5c9d8f3a-2b1e-4c7a-9f4d-1a2b3c4d5e6f'),
		displayOptions: { show: { resource: ['tag'], operation: ['get', 'delete', 'tagAssets', 'untagAssets'] } },
	},

	bulk.field,
];
