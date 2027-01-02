// Runs the real rollback script (ADR 0011) against a fake Cloudflare Pages API.
import { spawnSync } from 'node:child_process';
import { expect, test } from '@playwright/test';

const deployment = (id: string, day: number, status = 'success', environment = 'production') => ({
    id,
    environment,
    created_on: `2027-01-0${day}T00:00:00Z`,
    latest_stage: { status },
});

// Not in order of date, because the script must not depend on the order of the API.
const deployments = [
    deployment('oldest', 1),
    deployment('newest', 5),
    deployment('preview', 4, 'success', 'preview'),
    deployment('failed', 3, 'failure'),
    deployment('previous', 2),
];

/** Loaded before the script, so no request leaves the process. */
const fakeApi = `
    const deployments = ${JSON.stringify(deployments)};
    globalThis.fetch = async (url, { method = 'GET' } = {}) => {
        const path = url.split('/pages/projects/kelderro-nl')[1];
        if (method === 'POST') console.log('POST ' + path);
        const result =
            path === '' ? { canonical_deployment: deployments.find(d => d.id === process.env.LIVE) }
            : path.startsWith('/deployments?') ? deployments
            : deployments.find(d => path.split('/')[2] === d.id);
        return Response.json({ success: true, result });
    };
`;

function run(live: string, ...args: string[]) {
    const { status, stdout, stderr } = spawnSync(
        process.execPath,
        [
            '--import',
            `data:text/javascript,${encodeURIComponent(fakeApi)}`,
            'scripts/pages-production.mjs',
            ...args,
        ],
        {
            encoding: 'utf8',
            env: { LIVE: live, CLOUDFLARE_API_TOKEN: 'fake', CLOUDFLARE_ACCOUNT_ID: 'fake' },
        }
    );
    return { status, stderr, posts: stdout.match(/^POST .*$/gm) ?? [] };
}

test.describe('rollback', () => {
    for (const [name, live, target, restored] of [
        ['skips failed and preview deployments', 'newest', '', 'previous'],
        ['goes further back when production was already rolled back', 'previous', '', 'oldest'],
        ['uses the deployment that was asked for', 'newest', 'oldest', 'oldest'],
    ] as const) {
        test(name, () => {
            const { status, posts } = run(live, 'rollback', target);
            expect(posts).toEqual([`POST /deployments/${restored}/rollback`]);
            expect(status).toBe(0);
        });
    }

    for (const [name, live, target, error] of [
        ['refuses a failed deployment', 'newest', 'failed', 'not a successful production'],
        ['refuses a preview deployment', 'newest', 'preview', 'not a successful production'],
        ['fails when there is nothing older', 'oldest', '', 'No successful production deployment'],
    ] as const) {
        test(name, () => {
            const { status, stderr, posts } = run(live, 'rollback', target);
            expect(posts).toEqual([]);
            expect(stderr).toContain(error);
            expect(status).toBe(1);
        });
    }
});

test('check-not-rolled-back fails only when a newer good deployment is not live', () => {
    expect(run('newest', 'check-not-rolled-back').status).toBe(0);
    const { status, stderr } = run('previous', 'check-not-rolled-back');
    expect(stderr).toContain('Production was rolled back');
    expect(status).toBe(1);
});
