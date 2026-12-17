import { expect, test } from 'playwright/test';
import { launchExtension } from '../support/extension';
import { startJenkinsServer } from '../support/jenkins-server';
import JenkinsOptionsPage from './pages/jenkins-options-page';

const job = (name: string) => ({
    _class: 'hudson.model.FreeStyleProject',
    buildable: true,
    fullName: name,
    inQueue: false,
    name,
    url: `https://ci.example.com/job/${name}/`,
});

const setup = async (projectsBody?: unknown) => {
    const server = await startJenkinsServer(projectsBody ? { projectsBody } : {});
    const { context, extensionId } = await launchExtension();
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`chrome-extension://${extensionId}/options.html`);
    const jenkins = new JenkinsOptionsPage(page);
    await jenkins.addService('Test Jenkins', server.url);
    await jenkins.showProjects();
    const close = async () => {
        await context.close();
        await server.close();
    };
    return { close, errors, jenkins, page };
};

test('group hidden by filter reappears when filter is cleared', async () => {
    const { close, errors, jenkins, page } = await setup();
    try {
        await jenkins.filter('acceptance-test-harness');
        await jenkins.expectGroupAbsent('job23');

        await jenkins.filter('');

        await jenkins.expectGroupVisible('job23');
        await jenkins.expectGroupVisible('Core');
        expect(errors).toEqual([]);
        await expect(page.getByPlaceholder('Search...')).toBeVisible();
    } finally {
        await close();
    }
});

test('filter with regex characters is matched as plain text', async () => {
    const { close, errors, jenkins, page } = await setup({
        jobs: [job('deploy (prod)'), job('build')],
    });
    try {
        await jenkins.filter('(');

        await jenkins.expectPipelineVisible('deploy (prod)');
        await expect(page.locator('.ui-match')).toHaveText(['(']);
        expect(errors).toEqual([]);
    } finally {
        await close();
    }
});

test('pipeline names are shown as text, not HTML', async () => {
    const { close, jenkins, page } = await setup({ jobs: [job('<b>bold</b>')] });
    try {
        await jenkins.filter('bold');

        await expect(page.getByText('<b>bold</b>')).toBeVisible();
        await expect(page.locator('.project-selection-container b')).toHaveCount(0);
    } finally {
        await close();
    }
});

test('selecting a whole group does not duplicate selected pipelines', async () => {
    const { close, jenkins } = await setup();
    try {
        await jenkins.expandGroup('job23');
        await jenkins.selectPipeline('master');

        await jenkins.selectGroup('job23');
        await jenkins.save();

        await jenkins.expectNoDuplicateSelectedPipelines();
    } finally {
        await close();
    }
});
