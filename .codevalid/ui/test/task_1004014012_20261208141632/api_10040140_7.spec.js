import { test, expect } from '../../helpers/codevalid-test.js';

// Heatmap rows (bottom to top): Assembly, Welding, Painting, Packaging. Painting row centre y = 84.
// GET /api/regions/floor-c/devices default fixture: 6 Floor C devices (4 online, 1 warning, 0 error, 1 offline).
test('Region Drill-down lists all and only that floor\'s devices', async ({ page }) => {
  await page.goto('/');
  const heatmap = page.locator('.chart-card').filter({ hasText: 'Device Utilization Heatmap' }).locator('[_echarts_instance_]');
  await heatmap.scrollIntoViewIfNeeded();
  await expect(heatmap.locator('canvas').first()).toBeVisible();
  await heatmap.hover({ position: { x: 172, y: 84 } });
  await heatmap.click({ position: { x: 172, y: 84 } });

  const modal = page.locator('.modal-content');
  await expect(modal.getByRole('heading', { name: 'Painting' })).toBeVisible();

  const rows = modal.getByRole('table').locator('tbody').getByRole('row');
  const floorC = ['PNT-C-001', 'PNT-C-002', 'PNT-C-003', 'PNT-C-004', 'PNT-C-005', 'PNT-C-006'];
  await expect(rows).toHaveCount(floorC.length);
  for (const id of floorC) {
    await expect(rows.filter({ hasText: id })).toHaveCount(1);
  }
  // No devices from Floors A, B or D
  await expect(rows.filter({ hasText: /WLD-B-|ASM-A-|PKG-D-|DEV-0/ })).toHaveCount(0);

  const stat = (label) => modal.locator('.glass-card').filter({ hasText: label });
  await expect(stat('Total Devices')).toContainText('6');
  await expect(stat('Online')).toContainText('4');
  await expect(stat('Warnings')).toContainText('1');
  await expect(stat('Critical')).toContainText('0');

  console.log('CODEVALID_TEST_ASSERTION_OK:api_10040140_7');
});
