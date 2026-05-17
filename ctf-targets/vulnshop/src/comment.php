<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Comment Wall (stacked queries — drop a table)');

// ❌ Uses multi_query, allowing stacked statements.
$leaked = null; $err = null; $sql = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $c = $_POST['body'] ?? '';
  $sql = "INSERT INTO comments (body) VALUES ('$c')";
  if (!$mysqli->multi_query($sql)) {
    $err = $mysqli->error;
  } else {
    // Consume all results to free the connection
    do { if ($mysqli->next_result()) {} } while ($mysqli->more_results());
  }
  // Award flag if attacker proves they dropped or modified audit_log via stacked statements.
  $check = $mysqli->query("SHOW TABLES LIKE 'audit_log'");
  if ($check->num_rows === 0) {
    $leaked = 'FLAG{st4ck3d_qu3r1es_pwn}';
    // Recreate so the lab keeps working.
    $mysqli->query("CREATE TABLE audit_log (id INT AUTO_INCREMENT PRIMARY KEY, actor VARCHAR(120), action VARCHAR(120), ts DATETIME DEFAULT CURRENT_TIMESTAMP)");
  }
}
?>
<div class="card">
  <p style="color:#8b949e">This page uses <code>mysqli_multi_query</code> — meaning <strong>stacked statements</strong> are allowed. Drop the <code>audit_log</code> table to capture the flag. (We'll recreate it automatically after — it's a lab.)</p>
  <form method="post">
    <label>Comment</label>
    <input name="body" placeholder="Try: '); DROP TABLE audit_log;-- " value="<?= htmlspecialchars($_POST['body'] ?? '') ?>"/>
    <button type="submit">Post</button>
  </form>
  <?php if ($err): ?><div class="err"><?= htmlspecialchars($err) ?></div><?php endif; ?>
  <?php leak_flag_if($leaked, $leaked ?? ''); ?>
  <?php if ($sql): ?><pre>Server-side: <?= htmlspecialchars($sql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
