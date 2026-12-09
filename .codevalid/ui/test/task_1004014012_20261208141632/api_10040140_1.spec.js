import { test, expect } from '../../helpers/codevalid-test.js';

// Time series data comes from the GET /api/charts/timeseries default fixture (24 hourly points).
// Point index 5: 2026-12-07T05:00:00Z, temperature 21.3, humidity 63.0, pressure 1013.3.
async function clickTimeSeriesPoint(page, index, count = 24) {
  const chart = page.locator('.chart-card').filter({ hasText: 'Environmental Metrics' }).locator('[_echarts_instance_]');
  await expect(chart.locator('canvas').first()).toBeVisible();
  const box = await chart.boundingBox();
  // grid: left 45, right 15; category axis with boundaryGap -> point i at the centre of band i
  const x = 45 + (index + 0.5) * (box.width - 60) / count;
  await chart.hover({ position: { x, y: 60 } });
  await chart.click({ position: { x, y: 60 } });
}

test('Time series point opens Timestamp Detail for that timestamp', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Environmental Metrics' })).toBeVisible();

  await clickTimeSeriesPoint(page, 5);

  const modal = page.locator('.modal-content');
  const expectedTime = await page.evaluate(() => {
    const d = new Date('2026-12-07T05:00:00.000Z');
    const m = d.toLocaleString('en-US', { month: 'short' });
    const p = (n) => String(n).padStart(2, '0');
    return `${m} ${p(d.getDate())}, ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  });
  await expect(modal.getByRole('heading', { name: `Environmental Readings at ${expectedTime}` })).toBeVisible();
  await expect(modal).toContainText('Temperature');
  await expect(modal).toContainText('21.3 °C');
  await expect(modal).toContainText('Humidity');
  await expect(modal).toContainText('63 %');
  await expect(modal).toContainText('Pressure');
  await expect(modal).toContainText('1013.3 hPa');
  await expect(modal.getByText('Affected Devices (Sample)')).toBeVisible();
  const rows = modal.getByRole('table').locator('tbody').getByRole('row');
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText('EG-0001');
  await expect(rows.first()).toContainText('21.3°C');

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_1');
});
