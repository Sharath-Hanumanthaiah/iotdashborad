import { test, expect } from '../../helpers/codevalid-test.js';

// GET /api/charts/timeseries default fixture: index 5 -> 05:00Z (21.3 °C, 63 %, 1013.3 hPa),
// index 16 -> 16:00Z (21.6 °C, 62.1 %, 1013.6 hPa).
async function clickTimeSeriesPoint(page, index, count = 24) {
  const chart = page.locator('.chart-card').filter({ hasText: 'Environmental Metrics' }).locator('[_echarts_instance_]');
  await expect(chart.locator('canvas').first()).toBeVisible();
  const box = await chart.boundingBox();
  const x = 45 + (index + 0.5) * (box.width - 60) / count;
  await chart.hover({ position: { x, y: 60 } });
  await chart.click({ position: { x, y: 60 } });
}

function localLabel(page, iso) {
  return page.evaluate((s) => {
    const d = new Date(s);
    const m = d.toLocaleString('en-US', { month: 'short' });
    const p = (n) => String(n).padStart(2, '0');
    return `${m} ${p(d.getDate())}, ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }, iso);
}

test('Timestamp Detail shows data for the clicked timestamp only', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();
  const modal = page.locator('.modal-content');
  const firstLabel = await localLabel(page, '2026-12-07T05:00:00.000Z');
  const secondLabel = await localLabel(page, '2026-12-07T16:00:00.000Z');

  // First point
  await clickTimeSeriesPoint(page, 5);
  await expect(modal.getByRole('heading', { name: `Environmental Readings at ${firstLabel}` })).toBeVisible();
  await expect(modal).toContainText('21.3 °C');
  await expect(modal).toContainText('63 %');
  await expect(modal).toContainText('1013.3 hPa');

  // Close it
  await modal.getByRole('button', { name: '✕' }).click();
  await expect(modal).toHaveCount(0);

  // Second point at a different timestamp
  await clickTimeSeriesPoint(page, 16);
  await expect(modal.getByRole('heading', { name: `Environmental Readings at ${secondLabel}` })).toBeVisible();
  await expect(modal).toContainText('21.6 °C');
  await expect(modal).toContainText('62.1 %');
  await expect(modal).toContainText('1013.6 hPa');
  const rows = modal.getByRole('table').locator('tbody').getByRole('row');
  await expect(rows.first()).toContainText('21.6°C');

  // Not the first one's data
  await expect(modal.getByRole('heading', { name: `Environmental Readings at ${firstLabel}` })).toHaveCount(0);
  await expect(modal).not.toContainText('21.3 °C');
  await expect(modal).not.toContainText('1013.3 hPa');
  await expect(modal.getByText('63 %', { exact: true })).toHaveCount(0);

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_2');
});
