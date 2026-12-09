import { test, expect } from '../../helpers/codevalid-test.js';

// Heatmap rows (bottom to top): Assembly, Welding, Painting, Packaging. Welding row centre y = 134.
// GET /api/regions/floor-b/devices default fixture: 5 Floor B devices (3 online, 1 warning, 1 error).
test('Heatmap cell opens Region Drill-down for that floor', async ({ page }) => {
  await page.goto('/');
  const heatmap = page.locator('.chart-card').filter({ hasText: 'Device Utilization Heatmap' }).locator('[_echarts_instance_]');
  await heatmap.scrollIntoViewIfNeeded();
  await expect(heatmap.locator('canvas').first()).toBeVisible();
  await heatmap.hover({ position: { x: 172, y: 134 } });
  await heatmap.click({ position: { x: 172, y: 134 } });

  const modal = page.locator('.modal-content');
  await expect(modal.getByRole('heading', { name: 'Welding' })).toBeVisible();

  const stat = (label) => modal.locator('.glass-card').filter({ hasText: label });
  await expect(stat('Total Devices')).toContainText('5');
  await expect(stat('Online')).toContainText('3');
  await expect(stat('Warnings')).toContainText('1');
  await expect(stat('Critical')).toContainText('1');

  await expect(modal.getByRole('heading', { name: 'Device Fleet' })).toBeVisible();
  const rows = modal.getByRole('table').locator('tbody').getByRole('row');
  await expect(rows).toHaveCount(5);
  for (const id of ['WLD-B-001', 'WLD-B-002', 'WLD-B-003', 'WLD-B-004', 'WLD-B-005']) {
    await expect(rows.filter({ hasText: id })).toHaveCount(1);
  }

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_6');
});
