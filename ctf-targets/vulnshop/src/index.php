<?php
$labs = [
  'comment'  => ['title' => 'Comment-based Admin Bypass',     'flag' => 'FLAG{c0mm3nt_byp4ss}',       'path' => 'admin-login.php'],
  'union'    => ['title' => 'UNION Data Extraction',          'flag' => 'FLAG{un10n_extr4ction_w1ns}','path' => 'search.php'],
  'blind'    => ['title' => 'Blind Boolean Injection',        'flag' => 'FLAG{bl1nd_b00l3an_3xfil}',  'path' => 'product.php'],
  'time'     => ['title' => 'Time-based Blind Injection',     'flag' => 'FLAG{t1m3_b4s3d_w0rks}',     'path' => 'check.php'],
  'error'    => ['title' => 'Error-based Extraction',         'flag' => 'FLAG{3rr0r_b4s3d_l34k}',     'path' => 'lookup.php'],
  'stacked'  => ['title' => 'Stacked Queries — Drop a Table', 'flag' => 'FLAG{st4ck3d_qu3r1es_pwn}',   'path' => 'comment.php'],
  'second'   => ['title' => 'Second-Order Injection',         'flag' => 'FLAG{s3c0nd_0rd3r_inj}',      'path' => 'profile.php'],
];
?>
<!doctype html><html><head><meta charset="utf-8"><title>VulnShop — CTF Targets</title>
<style>
  body{background:#0d1117;color:#e6edf3;font-family:'DM Sans',sans-serif;margin:0;padding:40px 24px;max-width:780px;margin:auto}
  h1{color:#f97316}
  .tag{display:inline-block;background:#3a1418;color:#ffa198;padding:3px 8px;border-radius:4px;font-size:11px;margin:0 0 24px}
  .lab{background:#161b22;border:1px solid #21262d;border-radius:8px;padding:16px;margin:10px 0;display:flex;justify-content:space-between;align-items:center}
  .lab a{color:#79c0ff;text-decoration:none;font-weight:600}
  .lab a:hover{color:#a5d6ff}
  .desc{color:#8b949e;font-size:13px;margin-top:2px}
</style></head><body>
<h1>🛡️ VulnShop — CTF Target Hub</h1>
<span class="tag">EDUCATIONAL USE ONLY · DO NOT DEPLOY TO PUBLIC INTERNET</span>
<p style="color:#8b949e;font-size:14px">7 intentionally vulnerable endpoints. Each one matches one of the SQLab injection labs.</p>
<?php foreach ($labs as $key => $info): ?>
  <div class="lab">
    <div>
      <a href="<?= $info['path'] ?>"><?= htmlspecialchars($info['title']) ?></a>
      <div class="desc">/<?= $info['path'] ?> &nbsp;·&nbsp; capture <?= htmlspecialchars($info['flag']) ?></div>
    </div>
    <a href="<?= $info['path'] ?>">attack →</a>
  </div>
<?php endforeach; ?>
</body></html>
