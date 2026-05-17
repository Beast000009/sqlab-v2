<?php
// VulnerableBank — intentionally vulnerable demo app for SQLab CTF training.
// Educational use only. Do not deploy in production.

require_once 'db.php';
$status = '';
$user = null;
$err = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $u = $_POST['username'] ?? '';
  $p = $_POST['password'] ?? '';

  // ❌ INTENTIONALLY VULNERABLE — concatenated SQL.
  $sql = "SELECT id, username, role, balance FROM users "
       . "WHERE username = '" . $u . "' "
       . "  AND password = '" . $p . "'";

  try {
    $rs = $mysqli->query($sql);
    if ($rs && $rs->num_rows > 0) {
      $user = $rs->fetch_assoc();
      $status = 'ok';
    } else {
      $status = 'bad';
      $err = $mysqli->error;
    }
  } catch (Throwable $e) {
    $status = 'error';
    $err = $e->getMessage();
  }
}
?>
<!doctype html><html><head><meta charset="utf-8"><title>VulnerableBank — Login</title>
<style>
  body{background:#0d1117;color:#e6edf3;font-family:'DM Sans',sans-serif;display:grid;
       place-items:center;min-height:100vh;margin:0;padding:20px;}
  .card{background:#161b22;border:1px solid #21262d;border-radius:12px;padding:36px;
        width:100%;max-width:420px;}
  h1{color:#388bfd;margin:0 0 6px;font-size:22px}
  .tag{display:inline-block;background:#3a1418;color:#ffa198;padding:2px 8px;
       border-radius:4px;font-size:11px;letter-spacing:.5px;margin-bottom:16px}
  label{display:block;color:#8b949e;font-size:12px;text-transform:uppercase;
        letter-spacing:.4px;margin:14px 0 6px}
  input{width:100%;background:#0d1117;border:1px solid #30363d;border-radius:6px;
        color:#e6edf3;padding:10px 12px;font-size:14px;box-sizing:border-box;
        font-family:'JetBrains Mono',monospace}
  button{margin-top:18px;background:#388bfd;color:#fff;border:0;padding:10px 18px;
         border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;width:100%}
  pre{background:#0d1117;border:1px solid #30363d;padding:10px 12px;border-radius:6px;
      font-size:11px;color:#8b949e;white-space:pre-wrap;word-break:break-all;margin-top:14px}
  .ok{background:#0d2818;border-color:#3fb95040;color:#3fb950;padding:12px 14px;
      border-radius:6px;margin-top:14px}
  .ok strong{color:#3fb950}
  .err{background:#3a1418;border-color:#f8514940;color:#ffa198;padding:12px 14px;
       border-radius:6px;margin-top:14px}
  .flag{background:#1f2937;border:1px dashed #fbbf24;color:#fbbf24;padding:14px;
        border-radius:8px;margin-top:14px;font-family:'JetBrains Mono',monospace;
        font-weight:700;text-align:center;letter-spacing:1px}
</style></head><body>
<form method="post" class="card">
  <h1>🏦 VulnerableBank</h1>
  <span class="tag">CTF TARGET · CUSTOMER PORTAL</span>
  <p style="color:#8b949e;font-size:13px;margin:0 0 14px">Sign in to view your balance.</p>

  <label>Username</label>
  <input name="username" autofocus autocomplete="off" value="<?= htmlspecialchars($_POST['username'] ?? '') ?>"/>
  <label>Password</label>
  <input name="password" type="text" autocomplete="off"/>

  <button type="submit">Sign In</button>

  <?php if ($status === 'ok'): ?>
    <div class="ok">
      <strong>Welcome, <?= htmlspecialchars($user['username']) ?>!</strong><br>
      Role: <?= htmlspecialchars($user['role']) ?> · Balance: $<?= number_format($user['balance'], 2) ?>
    </div>
    <?php if (($user['role'] ?? '') === 'admin'): ?>
      <div class="flag">
        🚩 FLAG{<?= getenv('SQLAB_FLAG') ?: 'sqli_or_1_eq_1_bypass' ?>}
      </div>
    <?php else: ?>
      <div style="color:#8b949e;font-size:12px;margin-top:8px">
        Logged in, but as a regular user. The flag is for admin access only.
      </div>
    <?php endif; ?>
  <?php elseif ($status === 'bad'): ?>
    <div class="err">Invalid credentials.</div>
  <?php elseif ($status === 'error'): ?>
    <div class="err"><strong>DB error:</strong> <?= htmlspecialchars($err) ?></div>
  <?php endif; ?>

  <pre>// Server-side query (deliberately vulnerable):
SELECT id, username, role, balance
FROM users
WHERE username = '<?= htmlspecialchars($_POST['username'] ?? '') ?>'
  AND password = '<?= htmlspecialchars($_POST['password'] ?? '') ?>'</pre>
</form>
</body></html>
