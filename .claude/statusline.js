#!/usr/bin/env node
// Two-line Claude Code status line: repo info on top, context info below.
// Values marked ~ are estimates from the session log. Self-check: node statusline.js --test
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const WARN_PCT = 80; // show "→ /compact" at this % of the auto-compact limit...
const WARN_TOKENS = 200_000; // ...or at this many tokens, whichever comes first
const BIG_ITEM = 10_000; // "biggest" turns yellow above this
const BIG_BASE_PCT = 20; // "base" turns yellow above this % of the auto-compact limit
const CHARS_PER_TOKEN = 3.5; // ponytail: flat ratio, use a real tokenizer if the ~ values drift too far
const IMAGE_TOKENS = 1500;

const paint = code => s => `\x1b[${code}m${s}\x1b[0m`;
const [red, green, yellow, blue, cyan, dim] = [31, 32, 33, 34, 36, 2].map(paint);
const SEP = dim(' │ ');
const width = s => [...s.replace(/\x1b\[\d+m/g, '')].length;
// Names come from files and commands: drop control characters so they can't affect the terminal.
const clean = s => String(s).replace(/[\x00-\x1f\x7f-\x9f]/g, ' ').trim();
const clip = (s, n = 28) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const k = n => (n >= 999_500 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.round(n)}`);

function tokens(content) {
    if (content == null) return 0;
    if (typeof content === 'string') return content.length / CHARS_PER_TOKEN;
    if (Array.isArray(content)) return content.reduce((sum, block) => sum + tokens(block), 0);
    if (content.type === 'image') return IMAGE_TOKENS;
    if (content.type === 'text') return tokens(content.text);
    return JSON.stringify(content).length / CHARS_PER_TOKEN;
}

function describe(name, input = {}) {
    if (name.startsWith('mcp__')) return ['MCP', name.split('__').pop()];
    const file = input.file_path || input.notebook_path;
    if (file) return [name, path.basename(file)];
    if (name === 'Bash') {
        const command = String(input.command || '').replace(/^\s*cd\s+[^;&\n]+(?:&&|;|\n)\s*/, '');
        return [name, command.trim().split(/\s+/).filter((word, i, all) => !all.slice(0, i + 1).every(w => /^\w+=/.test(w))).slice(0, 2).join(' ') || name];
    }
    if (name === 'Skill') return [name, input.skill || name];
    return [name, name];
}

function analyse(log) {
    let entries = []; // { uuid, id, tokens }
    const tools = new Map(); // tool_use id -> [group, label]
    let base = 0;
    let promptTokens = 0;
    for (const line of log.split('\n')) {
        if (!/"type":\s*"(?:user|assistant)"|"compact_boundary"/.test(line)) continue;
        let row;
        try { row = JSON.parse(line); } catch { continue; } // last line may be half-written
        if (row.isSidechain) continue;
        if (row.subtype === 'compact_boundary') {
            const kept = row.compactMetadata?.preservedMessages || {};
            const uuids = new Set([...(kept.uuids || []), ...(kept.allUuids || [])]);
            entries = entries.filter(e => uuids.has(e.uuid));
            continue;
        }
        if (row.type !== 'user' && row.type !== 'assistant') continue;
        const content = row.message?.content;
        if (!base && row.type === 'user') promptTokens += tokens(content);
        const usage = row.message?.usage;
        if (!base && usage) {
            const total = (usage.input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.cache_read_input_tokens || 0);
            if (total) base = Math.max(1, total - promptTokens);
        }
        if (row.sourceToolUseID && tools.has(row.sourceToolUseID)) { // skill text arrives as its own message
            entries.push({ uuid: row.uuid, id: row.sourceToolUseID, tokens: tokens(content) });
            continue;
        }
        if (!Array.isArray(content)) continue;
        for (const block of content) {
            if (block.type === 'tool_use') {
                tools.set(block.id, describe(block.name, block.input));
                entries.push({ uuid: row.uuid, id: block.id, tokens: tokens(JSON.stringify(block.input)) });
            } else if (block.type === 'tool_result') {
                entries.push({ uuid: row.uuid, id: block.tool_use_id, tokens: tokens(block.content) });
            }
        }
    }
    const groups = {};
    const items = {};
    for (const e of entries) {
        const [group] = tools.get(e.id) || ['other'];
        groups[group] = (groups[group] || 0) + e.tokens;
        items[e.id] = (items[e.id] || 0) + e.tokens;
    }
    const desc = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
    const [biggest] = desc(items);
    return {
        base,
        top: desc(groups),
        biggest: biggest && [(tools.get(biggest[0]) || ['', 'other'])[1], biggest[1]],
    };
}

// Claude Code reports usage as a rounded % of the auto-compact limit, not the limit itself.
// Pick the roundest limit that fits that %; it gets more exact as usage grows.
function compactLimit(total, usedPct, size) {
    if (!total || !usedPct) return size;
    const low = total / ((usedPct + 0.5) / 100);
    const high = Math.min(size, total / ((usedPct - 0.5) / 100));
    for (const step of [1e6, 5e5, 2e5, 1e5, 5e4, 1e4, 1e3]) {
        const limit = Math.floor(high / step) * step;
        if (limit && limit >= low) return limit;
    }
    return Math.min(size, Math.round(total / (usedPct / 100)));
}

function contextLine(data, log, max) {
    const ctx = data.context_window || {};
    const total = ctx.total_input_tokens || 0;
    const size = compactLimit(total, ctx.used_percentage, ctx.context_window_size || 200_000);
    const cost = `$${(data.cost?.total_cost_usd || 0).toFixed(2)}`;
    if (!total) return ['ctx --', cost].join(SEP); // no response yet, or just compacted

    const pct = Math.round(ctx.used_percentage ?? (total / size) * 100);
    const warn = pct >= WARN_PCT || total >= WARN_TOKENS;
    const color = warn ? red : pct >= 60 ? yellow : green;
    const filled = Math.min(10, Math.round(pct / 10));
    const bar = `ctx ${color('▓'.repeat(filled))}${dim('░'.repeat(10 - filled))} ${color(`${pct}%`)}`;
    const advice = warn ? red(' → /compact') : '';

    const { base: rawBase, top, biggest } = analyse(log);
    const base = Math.min(rawBase, total);
    const used = top.reduce((sum, [, n]) => sum + n, 0);
    const scale = used > total - base ? (total - base) / used : 1; // estimates can't exceed the real total
    const parts = [
        `${bar} ${k(total)}/${k(size)}${advice}`,
        base && (base / size * 100 > BIG_BASE_PCT ? yellow : dim)(`base ~${k(base)}`),
        top.length && dim(`top: ${top.slice(0, 2).map(([name, n]) => `~${clip(clean(name))} ${k(n * scale)}`).join(' · ')}`),
        biggest && (biggest[1] * scale > BIG_ITEM ? yellow : dim)(`biggest: ~${clip(clean(biggest[0]))} ${k(biggest[1] * scale)}`),
    ];
    const render = p => [...p, cost].filter(Boolean).join(SEP);
    while (parts.length > 1 && width(render(parts)) > max) parts.pop(); // drops biggest, then top, then base
    if (width(render(parts)) > max) parts[0] = bar + advice;
    return render(parts);
}

function git(cwd, ...args) {
    try {
        return execFileSync('git', ['--no-optional-locks', '-C', cwd, ...args], { encoding: 'utf8', timeout: 2000, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    } catch { return ''; }
}

function repoLine(cwd, max) {
    const home = os.homedir();
    const full = clean(cwd === home || cwd.startsWith(home + '/') ? '~' + cwd.slice(home.length) : cwd);
    const parts = [full];
    const status = git(cwd, 'status', '--porcelain=v2', '--branch');
    if (status) {
        const head = status.match(/^# branch\.head (.+)$/m)?.[1] || '?';
        const branch = head === '(detached)' ? status.match(/^# branch\.oid (.{7})/m)?.[1] || head : head;
        const ahead = +(status.match(/^# branch\.ab \+(\d+)/m)?.[1] || 0);
        const dirty = status.split('\n').filter(l => l && !l.startsWith('#')).length;
        parts.push((/^(main|master)$/.test(branch) ? red : cyan)(clean(branch)));
        parts.push([dirty && yellow(`● ${dirty}`), ahead && blue(`↑${ahead}`)].filter(Boolean).join(' '));
        let added = 0, removed = 0;
        for (const l of git(cwd, 'diff', '--numstat', 'HEAD').split('\n')) {
            const [a, r] = l.split('\t');
            added += +a || 0;
            removed += +r || 0;
        }
        parts.push(added || removed ? `${green(`+${added}`)} ${red(`−${removed}`)}` : '');
    }
    const render = () => parts.filter(Boolean).join(SEP);
    if (width(render()) > max && full.split('/').length > 2) parts[0] = `…/${path.basename(full)}`;
    if (width(render()) > max) parts.length = Math.min(parts.length, 3);
    return render();
}

function test() {
    const assert = require('assert');
    const row = o => JSON.stringify(o);
    const use = (uuid, id, name, input) => row({ type: 'assistant', uuid, message: { usage: { input_tokens: 18_000 }, content: [{ type: 'tool_use', id, name, input }] } });
    const result = (uuid, id, chars) => row({ type: 'user', uuid, message: { content: [{ type: 'tool_result', tool_use_id: id, content: 'x'.repeat(chars) }] } });
    const before = [
        row({ type: 'user', uuid: 'p', message: { content: 'x'.repeat(3500) } }),
        use('a', '1', 'Read', { file_path: '/x/big\x1b.json' }), result('b', '1', 70_000),
        use('c', '2', 'Bash', { command: 'cd /x && CI=1 npm test --all' }), result('d', '2', 35_000),
        '{"type":"user", half-written',
    ];
    const a = analyse(before.join('\n'));
    assert.equal(a.base, 17_000);
    assert.deepEqual(a.top.map(t => t[0]), ['Read', 'Bash']);
    assert.equal(a.biggest[0], 'big\x1b.json');
    const boundary = row({ type: 'system', subtype: 'compact_boundary', compactMetadata: { preservedMessages: { uuids: ['c', 'd'] } } });
    const b = analyse([...before, boundary].join('\n'));
    assert.deepEqual(b.top.map(t => t[0]), ['Bash']);
    assert.equal(b.biggest[0], 'npm test');

    const line = (total, size, max = 200) => contextLine({ context_window: { total_input_tokens: total, context_window_size: size }, cost: { total_cost_usd: 1.2 } }, before.join('\n'), max).replace(/\x1b\[\d+m/g, '');
    assert.match(line(84_000, 200_000), /42% 84k\/200k │ base ~17k │ top: ~Read 20k · ~Bash 10k │ biggest: ~big .json 20k │ \$1\.20/);
    assert.doesNotMatch(line(158_000, 200_000), /compact/);
    assert.match(line(160_000, 200_000), /→ \/compact/);
    assert.doesNotMatch(line(199_000, 1_000_000), /compact/);
    assert.match(line(200_000, 1_000_000), /20% 200k\/1M → \/compact/);
    assert.match(line(20_000, 200_000), /Read 2k · ~Bash 1k/); // scaled to fit the real total
    assert.equal(line(84_000, 200_000, 30), 'ctx ▓▓▓▓░░░░░░ 42% │ $1.20');
    assert.equal(line(0, 200_000), 'ctx -- │ $1.20');
    assert.equal(compactLimit(48_954, 12, 1_000_000), 400_000); // real Opus 5.6 values
    assert.equal(compactLimit(48_747, 5, 1_000_000), 1_000_000); // real Opus 5.5 values
    assert.equal(compactLimit(160_000, 80, 200_000), 200_000);
    assert.equal(compactLimit(5_000, null, 200_000), 200_000);
    console.log('ok');
}

if (process.argv[2] === '--test') {
    test();
} else {
    const data = JSON.parse(fs.readFileSync(0, 'utf8'));
    const max = (+process.env.COLUMNS || 200) - 4;
    let log = '';
    try { log = fs.readFileSync(data.transcript_path, 'utf8'); } catch { /* new session: no log yet */ }
    console.log(repoLine(data.workspace?.current_dir || data.cwd || process.cwd(), max));
    console.log(contextLine(data, log, max));
    console.log('\x1b[0m \x1b[0m'); // spacer above the mode line; a bare blank line could be trimmed
}
