<?php
// Shared chrome for every vulnerable endpoint. NOT a security shell — just a layout helper.

function vulnshop_head($title) {
  ?>
  <!doctype html><html><head><meta charset="utf-8"><title><?= htmlspecialchars($title) ?> · VulnShop</title>
  <style>
    body{background:#0d1117;color:#e6edf3;font-family:'DM Sans',sans-serif;margin:0;padding:40px 24px;max-width:760px;margin:auto}
    a{color:#79c0ff;text-decoration:none}
    h1{color:#f97316;margin:0 0 6px;font-size:22px}
    .tag{display:inline-block;background:#3a1418;color:#ffa198;padding:2px 8px;border-radius:4px;font-size:11px;letter-spacing:.4px;margin-bottom:16px}
    .card{background:#161b22;border:1px solid #21262d;border-radius:12px;padding:24px;margin-top:14px}
    label{display:block;color:#8b949e;font-size:12px;text-transform:uppercase;letter-spacing:.4px;margin:14px 0 6px}
    input,select,textarea{width:100%;background:#0d1117;border:1px solid #30363d;border-radius:6px;color:#e6edf3;padding:10px 12px;font-size:14px;box-sizing:border-box;font-family:'JetBrains Mono',monospace}
    button{margin-top:14px;background:#388bfd;color:#fff;border:0;padding:10px 18px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600}
    pre{background:#0d1117;border:1px solid #30363d;padding:10px 12px;border-radius:6px;font-size:11px;color:#8b949e;white-space:pre-wrap;word-break:break-all;margin-top:14px}
    .ok{background:#0d2818;border-color:#3fb95040;color:#3fb950;padding:12px 14px;border-radius:6px;margin-top:14px}
    .err{background:#3a1418;border-color:#f8514940;color:#ffa198;padding:12px 14px;border-radius:6px;margin-top:14px}
    .flag{background:#1f2937;border:1px dashed #fbbf24;color:#fbbf24;padding:14px;border-radius:8px;margin-top:14px;font-family:'JetBrains Mono',monospace;font-weight:700;text-align:center;letter-spacing:1px}
    table{width:100%;border-collapse:collapse;margin-top:12px}
    td,th{padding:6px 10px;border-bottom:1px solid #21262d;text-align:left;font-size:13px}
    th{color:#8b949e;font-weight:600}
  </style></head><body>
  <p><a href="/">← All labs</a></p>
  <h1><?= htmlspecialchars($title) ?></h1>
  <?php
}

function vulnshop_foot() {
  echo '</body></html>';
}

function leak_flag_if($cond, $flag) {
  if ($cond) echo '<div class="flag">🚩 ' . htmlspecialchars($flag) . '</div>';
}
