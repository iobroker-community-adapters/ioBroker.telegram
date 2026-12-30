const path = require('path');
const assert = require('node:assert/strict');
const { tests } = require('@iobroker/testing');

// Run integration tests - See https://github.com/ioBroker/testing for a detailed explanation and further options
tests.integration(path.join(__dirname, '..'), {
    defineAdditionalTests({ suite }) {
        suite('Communication channel', getHarness => {
            it('has a parent channel for every communication state on installation', async () => {
                const harness = getHarness();
                const parent = await harness.objects.getObjectAsync('telegram.0.communicate');
                assert.equal(parent?.type, 'channel');
                const { instanceObjects } = require('../io-package.json');
                for (const object of instanceObjects.filter(object => object._id.startsWith('communicate.'))) {
                    const child = await harness.objects.getObjectAsync(`telegram.0.${object._id}`);
                    assert.equal(child?.type, 'state', object._id);
                }
            });

            it('creates the missing channel on startup without deleting existing states', async function () {
                this.timeout(60000);
                const harness = getHarness();
                const parentId = 'telegram.0.communicate';
                const childId = `${parentId}.request`;
                // Recreate a pre-fix installation after the controller has loaded the updated instanceObjects.
                await harness.objects.delObjectAsync(parentId);
                assert.ok(!(await harness.objects.getObjectAsync(parentId)));
                const child = await harness.objects.getObjectAsync(childId);
                assert.equal(child?.type, 'state');
                await harness.states.setStateAsync(childId, { val: 'existing request', ack: true });
                // No token: the adapter does not contact Telegram or reset communication states.
                await harness.startAdapterAndWait();
                assert.equal((await harness.objects.getObjectAsync(parentId))?.type, 'channel');
                assert.equal((await harness.objects.getObjectAsync(childId))?.type, 'state');
                assert.equal((await harness.states.getStateAsync(childId))?.val, 'existing request');
                await harness.stopAdapter();
            });
        });
    },
});
