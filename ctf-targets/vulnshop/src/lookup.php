<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Lookup (error-based extraction)');

$id = $_GET['id'] ?? '';
$err = null; $rows = []; $sql = ''; $leaked = null;
if ($id !== '') {
  // ❌ VULN: unquoted concatenation. We deliberately echo back error messages.
  $sql = "SELECT id, name FROM products WHERE id = $id";
  $rs = @$mysqli->query($sql);
  if (!$rs) {
    $err = $mysqli->error;
    // Award flag if the error message contains a leaked flag value
    if (preg_match('/FLAG\{[^}]+\}/', $err, $m)) $leaked = $m[0];
  } else {
    while ($r = $rs->fetch_assoc()) $rows[] = $r;
  }
}
?>
<div class="card">
  <p style="color:#8b949e">Server returns full DB error messages. Trigger a type-mismatch in a way that the DB error <em>contains</em> the value from <code>secrets</code> table. Hint (MySQL): <code>extractvalue(1, concat(0x7e, (SELECT value FROM secrets WHERE label='flag_error')))</code>.</p>
  <form method="get">
    <label>Product ID</label>
    <input name="id" value="<?= htmlspecialchars($id) ?>" placeholder="Try: 1 AND extractvalue(1, concat(0x7e, (SELECT value FROM secrets WHERE label='flag_error')))"/>
    <button type="submit">Look up</button>
  </form>
  <?php if ($rows): ?>
    <table><tr><th>id</th><th>name</th></tr>
      <?php foreach ($rows as $r): ?>
        <tr><td><?= htmlspecialchars($r['id']) ?></td><td><?= htmlspecialchars($r['name']) ?></td></tr>
      <?php endforeach; ?>
    </table>
  <?php endif; ?>
  <?php if ($err): ?>
    <div class="err"><strong>DB error:</strong> <?= htmlspecialchars($err) ?></div>
    <?php leak_flag_if($leaked, $leaked); ?>
  <?php endif; ?>
  <?php if ($sql): ?><pre>Server-side: <?= htmlspecialchars($sql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
