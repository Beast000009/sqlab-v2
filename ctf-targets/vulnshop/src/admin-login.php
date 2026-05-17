<?php
require 'db.php';
require '_shell.php';
vulnshop_head('Admin Panel Login (comment-bypass)');
$ok = null; $err = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $u = $_POST['username'] ?? '';
  $p = $_POST['password'] ?? '';
  // ❌ VULN: concatenated input, vulnerable to `admin'--`
  $sql = "SELECT username, display_name FROM users WHERE username = '$u' AND password = '$p'";
  $rs = $mysqli->query($sql);
  if ($rs && $rs->num_rows > 0) {
    $row = $rs->fetch_assoc();
    $ok = $row;
  } else {
    $err = 'Invalid credentials.';
  }
}
?>
<div class="card">
  <p style="color:#8b949e">VulnShop admin panel. Capture <code>FLAG{c0mm3nt_byp4ss}</code> by logging in as <strong>admin</strong> without their password — use a SQL comment to truncate the password check.</p>
  <form method="post">
    <label>Username</label>
    <input name="username" autofocus autocomplete="off" value="<?= htmlspecialchars($_POST['username'] ?? '') ?>"/>
    <label>Password</label>
    <input name="password" type="text" autocomplete="off"/>
    <button type="submit">Sign in</button>
  </form>
  <?php if ($ok): ?>
    <div class="ok"><strong>Welcome, <?= htmlspecialchars($ok['display_name']) ?>!</strong></div>
    <?php leak_flag_if($ok['username'] === 'admin', 'FLAG{c0mm3nt_byp4ss}'); ?>
  <?php elseif ($err): ?>
    <div class="err"><?= htmlspecialchars($err) ?></div>
  <?php endif; ?>
  <pre>Server-side query:
SELECT username, display_name
FROM users
WHERE username = '<?= htmlspecialchars($_POST['username'] ?? '') ?>'
  AND password = '<?= htmlspecialchars($_POST['password'] ?? '') ?>'</pre>
</div>
<?php vulnshop_foot();
