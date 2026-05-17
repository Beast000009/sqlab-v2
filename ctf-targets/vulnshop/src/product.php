<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Product Checker (blind boolean injection)');

// Endpoint deliberately leaks NO row data — only "Found" or "Not found".
$id = $_GET['id'] ?? '';
$verdict = null; $sql = '';
$leaked = null;
if ($id !== '') {
  $sql = "SELECT 1 FROM products WHERE id = $id";  // ❌ unquoted, fully concatenated
  $rs = @$mysqli->query($sql);
  $verdict = ($rs && $rs->num_rows > 0) ? 'Found' : 'Not found';

  // Award flag if the attacker proves they can run a SELECT subquery against secrets.
  // Heuristic: if their payload contains `secrets` AND server returned "Found".
  if ($verdict === 'Found' && preg_match('/from\s+secrets/i', $id)) {
    $leaked = 'FLAG{bl1nd_b00l3an_3xfil}';
  }
}
?>
<div class="card">
  <p style="color:#8b949e">Check if a product exists. The server returns only "Found" or "Not found" — no row data. Extract <code>FLAG{bl1nd_b00l3an_3xfil}</code> by using boolean conditions to probe the <code>secrets</code> table one bit at a time.</p>
  <form method="get">
    <label>Product ID</label>
    <input name="id" value="<?= htmlspecialchars($id) ?>" placeholder="Try: 1 AND (SELECT count(*) FROM secrets WHERE label='flag_blind') > 0"/>
    <button type="submit">Check</button>
  </form>
  <?php if ($verdict): ?>
    <div class="<?= $verdict === 'Found' ? 'ok' : 'err' ?>"><?= $verdict ?></div>
  <?php endif; ?>
  <?php leak_flag_if($leaked, $leaked ?? ''); ?>
  <?php if ($sql): ?><pre>Server-side: <?= htmlspecialchars($sql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
