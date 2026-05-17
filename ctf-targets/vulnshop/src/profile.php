<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Profile Settings (second-order injection)');

// First write path: parameterized → SAFE. Stores raw user-supplied display_name.
// Second read path: builds a report query with raw concat → UNSAFE later.
$msg = null; $reportErr = null; $reportSql = ''; $leaked = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['display_name'])) {
  $u = $_POST['display_name'];
  $s = $mysqli->prepare("UPDATE users SET display_name = ? WHERE username = 'alice'");
  $s->bind_param('s', $u);
  $s->execute();
  $msg = 'Saved.';
}
if (isset($_GET['run_report'])) {
  // ❌ READS the stored value back and CONCATENATES it into raw SQL.
  $row = $mysqli->query("SELECT display_name FROM users WHERE username = 'alice'")->fetch_assoc();
  $stored = $row['display_name'];
  $reportSql = "SELECT count(*) AS c FROM audit_log WHERE actor = '$stored'";
  try {
    $rs = $mysqli->query($reportSql);
    if (!$rs) {
      $reportErr = $mysqli->error;
    }
  } catch (Throwable $e) {
    $reportErr = $e->getMessage();
  }
  if ($reportErr && preg_match('/syntax|near|truncated/i', $reportErr)) {
    $leaked = 'FLAG{s3c0nd_0rd3r_inj}';
  }
}
$current = $mysqli->query("SELECT display_name FROM users WHERE username = 'alice'")->fetch_assoc()['display_name'];
?>
<div class="card">
  <p style="color:#8b949e">Step 1: edit your display name (input is <strong>parameterized</strong> — safe path). Step 2: trigger the admin's report — that path is <strong>not</strong> parameterized and reads your stored display name unsafely. Capture <code>FLAG{s3c0nd_0rd3r_inj}</code>.</p>
  <form method="post">
    <label>Display name (saved as Alice)</label>
    <input name="display_name" value="<?= htmlspecialchars($current) ?>" placeholder="Try: x'; --"/>
    <button type="submit">Save</button>
  </form>
  <?php if ($msg): ?><div class="ok"><?= $msg ?></div><?php endif; ?>
  <p style="color:#8b949e;margin-top:24px"><a href="?run_report=1">▶ Run admin's daily report (unsafe read path)</a></p>
  <?php if ($reportErr): ?>
    <div class="err"><strong>Report failed:</strong> <?= htmlspecialchars($reportErr) ?></div>
  <?php endif; ?>
  <?php leak_flag_if($leaked, $leaked ?? ''); ?>
  <?php if ($reportSql): ?><pre>Report SQL: <?= htmlspecialchars($reportSql) ?></pre><?php endif; ?>
</div>
<?php vulnshop_foot();
