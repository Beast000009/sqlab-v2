<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Product Search (UNION extraction)');
$cat = $_GET['category'] ?? '';
$rows = []; $err = null; $sql = '';
if ($cat !== '') {
  // ❌ VULN: concatenation
  $sql = "SELECT id, name, price FROM products WHERE category = '$cat'";
  $rs = $mysqli->query($sql);
  if ($rs) {
    while ($r = $rs->fetch_assoc()) $rows[] = $r;
  } else {
    $err = $mysqli->error;
  }
}
?>
<div class="card">
  <p style="color:#8b949e">Search by category. The query selects 3 columns. Use <code>UNION SELECT</code> to extract <code>secrets.value</code> from the <code>secrets</code> table.</p>
  <form method="get">
    <label>Category</label>
    <input name="category" value="<?= htmlspecialchars($cat) ?>" placeholder="e.g. Electronics or  '%' UNION SELECT id, value, 0 FROM secrets-- "/>
    <button type="submit">Search</button>
  </form>
  <?php if ($rows): ?>
    <table><tr><th>id</th><th>name / leaked column</th><th>price</th></tr>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td><?= htmlspecialchars($r['id']) ?></td>
          <td><?= htmlspecialchars($r['name']) ?></td>
          <td><?= htmlspecialchars($r['price']) ?></td>
        </tr>
      <?php endforeach; ?>
    </table>
    <?php
      // Award flag if any leaked row contains the secret flag.
      $hasFlag = false;
      foreach ($rows as $r) if (str_contains((string)$r['name'], 'FLAG{un10n_extr4ction_w1ns}')) { $hasFlag = true; break; }
      leak_flag_if($hasFlag, 'FLAG{un10n_extr4ction_w1ns}');
    ?>
  <?php endif; ?>
  <?php if ($err): ?><div class="err"><?= htmlspecialchars($err) ?></div><?php endif; ?>
  <?php if ($sql): ?><pre>Server-side: <?= htmlspecialchars($sql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
