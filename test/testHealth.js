const assert = require('node:assert');
const { healthFindings } = require('../build/health');

const NOW = Date.UTC(2026, 11, 16, 12, 0, 0);
const MINUTE = 60_000;
const ok = {
    pollingConflicts: [],
    tokenRejected: false,
    password: 'secret',
    doNotAcceptNewUsers: false,
    wrongPasswords: {},
    blockedChats: [],
};

describe('Findings for the system health of admin', () => {
    it('reports nothing while all is well', () => {
        assert.deepStrictEqual(healthFindings(ok, NOW), []);
        // only the saved users may use the bot: no password needed
        assert.deepStrictEqual(healthFindings({ ...ok, password: '', doNotAcceptNewUsers: true }, NOW), []);
    });

    it('reports a rejected token', () => {
        const [finding] = healthFindings({ ...ok, tokenRejected: true }, NOW);
        assert.deepStrictEqual([finding.check, finding.severity, finding.lens], ['tokenInvalid', 'error', 'config']);
        assert.strictEqual(finding.link, undefined);
    });

    it('reports another poller only while the conflicts go on', () => {
        // the quick retries after a restart are no conflict yet
        const race = [NOW - 12_000, NOW - 8_000, NOW - 4_000];
        assert.deepStrictEqual(healthFindings({ ...ok, pollingConflicts: race }, NOW), []);
        const lasting = [...race, NOW - 1_000];
        const [finding] = healthFindings({ ...ok, pollingConflicts: lasting }, NOW);
        assert.deepStrictEqual(
            [finding.check, finding.severity, finding.lens],
            ['pollingConflict', 'error', 'running'],
        );
        // gone 5 minutes after the last conflict
        assert.deepStrictEqual(healthFindings({ ...ok, pollingConflicts: lasting }, NOW + 5 * MINUTE), []);
    });

    it('warns about a bot that everyone can use', () => {
        const [finding] = healthFindings({ ...ok, password: '' }, NOW);
        assert.deepStrictEqual([finding.check, finding.severity, finding.lens], ['openBot', 'warning', 'security']);
    });

    it('reports repeated wrong passwords of the last 24 hours, one finding per user', () => {
        const wrongPasswords = {
            111: { name: 'Mallory', times: [NOW - 3 * MINUTE, NOW - 2 * MINUTE, NOW - MINUTE] },
            // a typo or two
            222: { name: 'Alice', times: [NOW - MINUTE, NOW - 30_000] },
            // too long ago
            333: { name: 'Bob', times: [NOW - 30 * 3_600_000, NOW - 29 * 3_600_000, NOW - 28 * 3_600_000] },
        };
        const findings = healthFindings({ ...ok, wrongPasswords }, NOW);
        assert.strictEqual(findings.length, 1);
        const [finding] = findings;
        assert.deepStrictEqual(
            [finding.check, finding.severity, finding.lens, finding.subject],
            ['passwordAttempts', 'warning', 'security', '111'],
        );
        assert.strictEqual(
            finding.message.en,
            'Wrong passwords from "Mallory" (ID 111) in the last 24 hours: 3. If you do not know this user, choose a stronger password',
        );
    });

    it('reports the chats that telegram does not deliver to', () => {
        const findings = healthFindings(
            {
                ...ok,
                blockedChats: [{ id: '42', name: 'Alice' }, { id: '-100' }],
            },
            NOW,
        );
        assert.deepStrictEqual(
            findings.map(f => [f.check, f.severity, f.lens, f.subject]),
            [
                ['blockedUsers', 'info', 'tidy', '42'],
                ['blockedUsers', 'info', 'tidy', '-100'],
            ],
        );
        assert.ok(findings[0].message.de.includes('"Alice" (ID 42)'), findings[0].message.de);
        assert.ok(findings[1].message.en.includes('to ID -100:'), findings[1].message.en);
    });

    it('has every text in every language and at most 20 findings', () => {
        const blockedChats = Array.from({ length: 30 }, (_, i) => ({ id: String(i), name: `User ${i}` }));
        const findings = healthFindings(
            {
                pollingConflicts: [NOW - 4_000, NOW - 3_000, NOW - 2_000, NOW - 1_000],
                tokenRejected: true,
                password: '',
                doNotAcceptNewUsers: false,
                wrongPasswords: { 1: { name: 'X', times: [NOW, NOW, NOW] } },
                blockedChats,
            },
            NOW,
        );
        assert.strictEqual(findings.length, 20);
        for (const finding of findings) {
            assert.ok(/^[A-Za-z0-9_-]+$/.test(finding.check), finding.check);
            // admin cuts longer titles and messages
            for (const [texts, max] of [
                [finding.title, 120],
                [finding.message, 500],
            ]) {
                assert.strictEqual(Object.keys(texts).length, 11);
                assert.ok(
                    Object.values(texts).every(text => text && !text.includes('%s') && text.length <= max),
                    JSON.stringify(texts),
                );
            }
        }
    });
});
