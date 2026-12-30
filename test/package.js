const path = require('path');
const assert = require('node:assert/strict');
const { tests } = require('@iobroker/testing');

// Validate the package files
tests.packageFiles(path.join(__dirname, '..'));

describe('Communication object structure', () => {
    it('defines a channel before the communication states', () => {
        const { instanceObjects } = require('../io-package.json');
        const index = instanceObjects.findIndex(object => object._id === 'communicate');
        assert.ok(index >= 0, 'Missing communicate channel');
        assert.equal(instanceObjects[index].type, 'channel');
        const states = instanceObjects.filter(object => object._id.startsWith('communicate.'));
        assert.ok(states.length > 0);
        assert.ok(states.every(object => object.type === 'state' && instanceObjects.indexOf(object) > index));
    });
});
