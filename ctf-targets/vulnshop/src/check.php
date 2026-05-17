<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Sleep Probe (time-based blind injection)');

// Endpoint: returns "OK" always. Only side channel is response time.
$id = $_GET['id'] ?? '';
$elapsed = null; $sql = ''; $leaked = null;
if ($id !== '') {
  $sql = "SELECT 1 FROM products WHERE id = $id";
  $t0 = microtime(true);
  @$mysqli->query($sql);
  $elapsed = round((microtime(true) - $t0) * 1000);
  if ($elapsed >= 1500 && preg_match('/sleep\s*\(/i', $id)) {
    $leaked = 'FLAG{t1m3_b4s3d_w0rks}';
  }
}
?>
<div class="card">
  <p style="color:#8b949e">Always responds "OK". Only the elapsed time differs. Force a measurable delay via <code>SLEEP()</code> tied to a boolean about the database — and you've proven time-based exfiltration.</p>
  <form method="get">
    <label>Product ID</label>
    <input name="id" value="<?= htmlspecialchars($id) ?>" placeholder="Try: 1 AND SLEEP(2)"/>
    <button type="submit">Check</button>
  </form>
  <?php if ($elapsed !== null): ?>
    <div class="ok">OK · elapsed <?= $elapsed ?> ms</div>
  <?php endif; ?>
  <?php leak_flag_if($leaked, $leaked ?? ''); ?>
  <?php if ($sql): ?><pre>Server-side: <?= htmlspecialchars($sql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
