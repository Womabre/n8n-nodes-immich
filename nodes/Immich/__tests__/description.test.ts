import { describe, expect, it } from 'vitest';
import { node } from './helpers/routing';

/**
 * Serialises the node description with functions (preSend, postReceive,
 * pagination hooks) recorded by name, so a refactor that swaps a hook shows up.
 */
function serialise(value: unknown): string {
	return JSON.stringify(
		value,
		(_key, entry: unknown) => (typeof entry === 'function' ? `[Function ${entry.name || 'anonymous'}]` : entry),
		2,
	);
}

describe('node description', () => {
	// Saved workflows depend on every operation value, parameter name, default and
	// routing rule. An intended change updates this snapshot (`vitest -u`) and the
	// diff shows exactly what users will see change.
	it('matches the committed snapshot', () => {
		expect(serialise(node.description)).toMatchSnapshot();
	});
});
