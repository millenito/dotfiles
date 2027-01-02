// space-layer.js: hold space for arrows, words, pages and F-keys. Karabiner runs this (ES5 only).
// Game mode: hold . and / together for a plain keyboard, and again to go back. The other keyboard
// rules in karabiner.json check the game_mode variable too.
//
// Like QMK's LT() with PERMISSIVE_HOLD: space + key is a shortcut when the key is released before
// space, or when space is held for TERM ms. Otherwise it was typing, and both are typed.
// Idea: https://github.com/gregorias/karabiner.ts-greg-mods
//
// After an edit, run scripts/karabiner_space_layer.sh to copy it into karabiner.json.
function main() {
  var TERM = 150 // ms
  var GAME_TERM = 250 // ms, so that typing ./ does not switch the mode
  var NAV = {
    h: ['left_arrow'], j: ['down_arrow'], k: ['up_arrow'], l: ['right_arrow'],
    w: ['right_arrow', 'left_option'], b: ['left_arrow', 'left_option'],
    e: ['right_arrow', 'left_command'], a: ['left_arrow', 'left_command'],
    u: ['page_up'], d: ['page_down'],
  }
  var FKEYS = '1 2 3 4 5 6 7 8 9 0 hyphen equal_sign'.split(' ') // F1-F12, built-in keyboard only
  var builtin = { type: 'device_if', identifiers: [{ is_built_in_keyboard: true }] }
  var both = {
    type: 'device_if',
    identifiers: [{ is_built_in_keyboard: true }, { product_id: 591, vendor_id: 1452 }], // Lofree
  }

  // space_layer: 0 off, 1 undecided, 2 on. space_pending: key pressed while undecided.
  function set(name, value) { return { set_variable: { name: name, value: value } } }
  function when(name, value) { return { type: 'variable_if', name: name, value: value } }
  function key(output, conditions) {
    var e = { key_code: output[0] }
    if (output[1]) e.modifiers = output.slice(1)
    if (conditions) e.conditions = conditions
    return e
  }
  function rule(from, conditions, to) {
    from.modifiers = { optional: ['any'] }
    return {
      type: 'basic', from: from, conditions: conditions, to: to,
      parameters: { 'basic.to_if_held_down_threshold_milliseconds': TERM },
    }
  }

  var undecided = when('space_layer', 1), on = when('space_layer', 2)
  var off = [set('space_pending', 0), set('space_layer', 0)]
  var keys = Object.keys(NAV).map(function (k) { return { k: k, out: NAV[k], device: both } })
    .concat(FKEYS.map(function (k, i) { return { k: k, out: ['f' + (i + 1)], device: builtin } }))

  var gameOff = { type: 'variable_unless', name: 'game_mode', value: 1 }, gameOn = when('game_mode', 1)
  var space = rule({ key_code: 'spacebar' }, [both, gameOff], [set('space_pending', 0), set('space_layer', 1)])
  space.to_if_held_down = [set('space_layer', 2)]
  space.to_if_alone = [key(['spacebar'])]
  // Space released first: it was typing, unless the hold time had passed.
  space.to_after_key_up = [key(['spacebar'], [undecided, { type: 'variable_unless', name: 'space_pending', value: 0 }])]
    .concat(keys.map(function (x) { return key([x.k], [undecided, when('space_pending', x.k)]) }))
    .concat(keys.map(function (x) { return key(x.out, [on, when('space_pending', x.k)]) }))
    .concat(off)

  var rules = [space]
  keys.forEach(function (x) {
    var pending = when('space_pending', x.k)
    var clear = { set_variable: { name: 'space_pending', value: 0 }, conditions: [pending] }
    var turnOn = { set_variable: { name: 'space_layer', value: 2 }, conditions: [pending] }
    rules.push(rule({ key_code: x.k }, [x.device, on], [key(x.out)]))
    var wait = rule({ key_code: x.k }, [x.device, undecided, when('space_pending', 0)], [set('space_pending', x.k)])
    wait.to_if_held_down = [clear, turnOn, key(x.out, [pending])]
    wait.to_after_key_up = [key(x.out, [pending]), clear, turnOn]
    rules.push(wait)
  })

  // Any other key while undecided: it was typing, so send what was held back first.
  // Caps lock and right command repeat their own rules here.
  var flush = [key(['spacebar'])]
    .concat(keys.map(function (x) { return key([x.k], [when('space_pending', x.k)]) }))
    .concat(off)
  var caps = rule({ key_code: 'caps_lock' }, [both, undecided], flush.concat(key(['right_control'])))
  caps.to_if_alone = [key(['escape'])]
  rules.push(
    caps,
    rule({ key_code: 'right_command' }, [both, undecided], flush.concat(key(['left_option', 'left_command', 'left_control']))),
    rule({ any: 'key_code' }, [both, undecided], flush.concat({ from_event: true }))
  )

  // Game mode switch. A shorter press is typing: send both keys in the order they went down.
  function message(text, condition) {
    return { set_notification_message: { id: 'game_mode', text: text }, conditions: [condition] }
  }
  ;[['period', 'slash'], ['slash', 'period']].forEach(function (pair) {
    var typed = pair.map(function (k) { return { key_code: k } })
    rules.push({
      type: 'basic', conditions: [both],
      from: { simultaneous: typed, simultaneous_options: { key_down_order: 'strict' } },
      parameters: {
        'basic.to_if_alone_timeout_milliseconds': GAME_TERM,
        'basic.to_if_held_down_threshold_milliseconds': GAME_TERM,
        'basic.to_delayed_action_delay_milliseconds': GAME_TERM,
      },
      to_if_alone: [typed[0], { key_code: pair[1], halt: true }],
      to_if_held_down: [
        { set_variable: { name: 'game_mode', value: 1 }, conditions: [gameOff] }, message('Game mode: plain keyboard', gameOff),
        { set_variable: { name: 'game_mode', value: 0 }, conditions: [gameOn] }, message('', gameOn),
      ],
      to_delayed_action: { to_if_invoked: [{ key_code: 'vk_none' }], to_if_canceled: typed },
    })
  })

  return { description: 'Built-in + Lofree: hold space = nav layer (space-layer.js)', manipulators: rules }
}

main()
