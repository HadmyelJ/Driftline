/**
 * Paints the claim and turns taps into mine() / buy() calls.
 * Prices and yields are decided in economy.ts. This file only shows them.
 */
import { bodies, timing, upgradeOrder, upgrades } from '../config/balance.ts'
import { levelLabel, statusLine, upgradeEffect } from '../game/copy.ts'
import {
  bodyById,
  canAfford,
  flowPerSec,
  isLocked,
  nextGoal,
  orePerTap,
  upgradeCost,
} from '../game/economy.ts'
import { formatDuration, formatNumber, formatRate } from '../game/format.ts'
import {
  buy,
  clearDiscarded,
  dismissPending,
  flush,
  getState,
  mine,
  park,
  resetClaim,
  subscribe,
  tick,
  unlock,
  wasDiscarded,
  boot,
} from '../game/store.ts'
import type { BodyId, UpgradeId } from '../game/types.ts'
import { playBuy, playTap, playUnlock, setSound, soundEnabled } from './audio.ts'
import { asteroidMarkup } from './asteroid.ts'
import { iconSvg } from './icons.ts'
import { startStars } from './stars.ts'

interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface CardRefs {
  root: HTMLElement
  ribbon: HTMLElement
  level: HTMLElement
  effect: HTMLElement
  button: HTMLButtonElement
  cost: HTMLElement
  cur: HTMLElement
}

interface ClaimRefs {
  root: HTMLElement
  ribbon: HTMLElement
  button: HTMLButtonElement
  cost: HTMLElement
  cur: HTMLElement
}

function must<T extends Element>(parent: ParentNode, selector: string): T {
  const node = parent.querySelector<T>(selector)
  if (!node) throw new Error(`Driftline is missing ${selector}`)
  return node
}

function signedRate(value: number): string {
  if (value > 0.004) return `+${formatRate(value)}`
  return formatRate(value)
}

export function mount(root: HTMLElement) {
  boot()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  root.innerHTML = `
    <canvas class="stars" aria-hidden="true"></canvas>
    <div class="console">
      <header class="header">
        <div class="brand-row">
          <div>
            <p class="wordmark">Drift<span>line</span></p>
            <p class="sector" data-field="where"></p>
          </div>
          <div class="tools">
            <button type="button" class="install" data-action="install" hidden>Install</button>
            <button type="button" class="icon-btn" data-action="sound"></button>
          </div>
        </div>
        <p class="banner" data-field="banner" hidden>
          <span>Couldn't read the saved claim, so this is a fresh start.</span>
          <button type="button" data-action="dismiss-banner">OK</button>
        </p>
        <div class="pills">
          <div class="pill ore" data-pill="ore">
            <span class="pill-label">Ore</span>
            <span class="pill-value" data-field="ore"></span>
            <span class="pill-rate" data-field="ore-rate"></span>
          </div>
          <div class="pill credits">
            <span class="pill-label">Credits</span>
            <span class="pill-value" data-field="credits"></span>
            <span class="pill-rate" data-field="credit-rate"></span>
          </div>
        </div>
      </header>
      <main class="stage">
        <button type="button" class="rock" data-action="mine">
          <span class="reticle" aria-hidden="true"></span>
          <span class="art" data-field="art"></span>
          <span class="rock-name" data-field="rock-name"></span>
          <span class="rock-yield" data-field="rock-yield"></span>
        </button>
        <p class="status" data-field="status"></p>
        <div class="goal" data-field="goal">
          <div class="goal-top">
            <span class="goal-kicker" data-field="goal-kicker">Next</span>
            <span class="goal-label" data-field="goal-label"></span>
            <span class="goal-frac" data-field="goal-frac"></span>
          </div>
          <div class="track"><div class="fill" data-field="goal-fill"></div></div>
        </div>
        <div class="floats" data-field="floats"></div>
      </main>
      <nav class="tabs" role="tablist" aria-label="Claim sections">
        <button type="button" role="tab" id="tab-rig" data-tab="rig" aria-selected="true" aria-controls="panel-rig">
          <span class="tab-ico"></span>
          <span class="tab-label">Rig <i class="dot" data-field="rig-dot" hidden></i></span>
        </button>
        <button type="button" role="tab" id="tab-claims" data-tab="claims" aria-selected="false" aria-controls="panel-claims">
          <span class="tab-ico"></span>
          <span class="tab-label">Claims <i class="dot" data-field="claims-dot" hidden></i></span>
        </button>
        <button type="button" role="tab" id="tab-survey" data-tab="survey" aria-selected="false" aria-controls="panel-survey">
          <span class="tab-ico"></span>
          <span class="tab-label">Survey</span>
        </button>
      </nav>
      <section class="dock">
        <div class="panel" id="panel-rig" role="tabpanel" data-panel="rig" aria-labelledby="tab-rig">
          <h2 class="panel-title">Ore works</h2>
          <p class="panel-lead">Spend ore on the cutters. Hold a button to keep buying.</p>
          <div data-field="ore-cards"></div>
          <h2 class="panel-title">Credit works</h2>
          <p class="panel-lead">Bigger jobs. Locked until the refinery is burning.</p>
          <div data-field="credit-cards"></div>
        </div>
        <div class="panel" id="panel-claims" role="tabpanel" data-panel="claims" aria-labelledby="tab-claims" hidden>
          <h2 class="panel-title">Claims</h2>
          <p class="panel-lead">Park the rig on one rock. A richer seam multiplies the ore you cut and the credits you mint.</p>
          <div data-field="claims"></div>
        </div>
        <div class="panel" id="panel-survey" role="tabpanel" data-panel="survey" aria-labelledby="tab-survey" hidden>
          <h2 class="panel-title">Survey</h2>
          <div class="stats">
            <div class="stat"><span>Ore hauled</span><strong data-stat="hauled"></strong></div>
            <div class="stat"><span>Credits minted</span><strong data-stat="minted"></strong></div>
            <div class="stat"><span>Ore cracked</span><strong data-stat="cracked"></strong></div>
            <div class="stat"><span>Taps</span><strong data-stat="taps"></strong></div>
            <div class="stat"><span>Time on claim</span><strong data-stat="time"></strong></div>
            <div class="stat"><span>Drones</span><strong data-stat="drones"></strong></div>
            <div class="stat"><span>Drill</span><strong data-stat="drill"></strong></div>
            <div class="stat"><span>Seam</span><strong data-stat="seam"></strong></div>
          </div>
          <h2 class="panel-title">Claim log</h2>
          <ul class="log" data-field="log"></ul>
          <div class="note">
            <p><strong>How the claim works.</strong> <span data-field="how"></span></p>
            <p>Add Driftline to your home screen and it opens like an app. This browser keeps the claim.</p>
            <p>iPhone: Share, then Add to Home Screen. Android: the browser menu, then Install app or Add to Home screen.</p>
            <button type="button" class="install wide" data-action="install-survey" hidden>Install</button>
          </div>
          <button type="button" class="scrap" data-action="scrap">Scrap this claim</button>
        </div>
      </section>
      <p class="sr" aria-live="polite" data-field="live"></p>
    </div>
    <div class="modal-root" data-field="modal" hidden>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-field="sheet"></div>
    </div>
  `

  const consoleEl = must<HTMLElement>(root, '.console')
  const canvas = must<HTMLCanvasElement>(root, '.stars')
  startStars(canvas)

  const where = must<HTMLElement>(consoleEl, '[data-field="where"]')
  const banner = must<HTMLElement>(consoleEl, '[data-field="banner"]')
  const oreValue = must<HTMLElement>(consoleEl, '[data-field="ore"]')
  const creditValue = must<HTMLElement>(consoleEl, '[data-field="credits"]')
  const oreRate = must<HTMLElement>(consoleEl, '[data-field="ore-rate"]')
  const creditRate = must<HTMLElement>(consoleEl, '[data-field="credit-rate"]')
  const orePill = must<HTMLElement>(consoleEl, '[data-pill="ore"]')
  const stage = must<HTMLElement>(consoleEl, '.stage')
  const rock = must<HTMLButtonElement>(consoleEl, '[data-action="mine"]')
  const art = must<HTMLElement>(consoleEl, '[data-field="art"]')
  const rockName = must<HTMLElement>(consoleEl, '[data-field="rock-name"]')
  const rockYield = must<HTMLElement>(consoleEl, '[data-field="rock-yield"]')
  const status = must<HTMLElement>(consoleEl, '[data-field="status"]')
  const goal = must<HTMLElement>(consoleEl, '[data-field="goal"]')
  const goalKicker = must<HTMLElement>(consoleEl, '[data-field="goal-kicker"]')
  const goalLabel = must<HTMLElement>(consoleEl, '[data-field="goal-label"]')
  const goalFrac = must<HTMLElement>(consoleEl, '[data-field="goal-frac"]')
  const goalFill = must<HTMLElement>(consoleEl, '[data-field="goal-fill"]')
  const floats = must<HTMLElement>(consoleEl, '[data-field="floats"]')
  const rigDot = must<HTMLElement>(consoleEl, '[data-field="rig-dot"]')
  const claimsDot = must<HTMLElement>(consoleEl, '[data-field="claims-dot"]')
  const how = must<HTMLElement>(consoleEl, '[data-field="how"]')
  const logList = must<HTMLElement>(consoleEl, '[data-field="log"]')
  const live = must<HTMLElement>(consoleEl, '[data-field="live"]')
  const soundButton = must<HTMLButtonElement>(consoleEl, '[data-action="sound"]')
  const installButton = must<HTMLButtonElement>(consoleEl, '[data-action="install"]')
  const surveyInstall = must<HTMLButtonElement>(consoleEl, '[data-action="install-survey"]')
  const modal = must<HTMLElement>(root, '[data-field="modal"]')
  const sheet = must<HTMLElement>(root, '[data-field="sheet"]')
  const tabButtons = [...consoleEl.querySelectorAll<HTMLButtonElement>('[data-tab]')]
  const panels = [...consoleEl.querySelectorAll<HTMLElement>('[data-panel]')]
  const statNodes = new Map<string, HTMLElement>()
  for (const node of consoleEl.querySelectorAll<HTMLElement>('[data-stat]')) {
    statNodes.set(node.dataset.stat ?? '', node)
  }

  how.textContent = `Tap the rock for ore. Drones earn ore while you are away, up to ${timing.offlineCapHours} hours. The refinery burns ore into credits. Credits open richer claims, and the seam there multiplies everything you cut.`

  if (wasDiscarded()) banner.hidden = false
  banner.querySelector('button')?.addEventListener('click', () => {
    banner.hidden = true
    clearDiscarded()
  })

  const cards = new Map<UpgradeId, CardRefs>()
  const oreHost = must<HTMLElement>(consoleEl, '[data-field="ore-cards"]')
  const creditHost = must<HTMLElement>(consoleEl, '[data-field="credit-cards"]')
  for (const id of upgradeOrder) {
    const spec = upgrades[id]
    const card = document.createElement('article')
    card.className = `card ${spec.currency}`
    card.innerHTML = `
      <div class="ico">${iconSvg[id]}</div>
      <div class="meta">
        <p class="ribbon" hidden>Next</p>
        <h3></h3>
        <p class="blurb"></p>
        <p class="effect"></p>
      </div>
      <button type="button" class="buy ${spec.currency}">
        <span class="buy-cost"></span>
        <span class="buy-cur"></span>
      </button>
    `
    const title = must<HTMLElement>(card, 'h3')
    title.append(spec.name, ' ')
    const level = document.createElement('span')
    level.className = 'lv'
    title.append(level)
    must<HTMLElement>(card, '.blurb').textContent = spec.blurb
    const button = must<HTMLButtonElement>(card, 'button')
    const refs: CardRefs = {
      root: card,
      ribbon: must(card, '.ribbon'),
      level,
      effect: must(card, '.effect'),
      button,
      cost: must(card, '.buy-cost'),
      cur: must(card, '.buy-cur'),
    }
    cards.set(id, refs)
    ;(spec.currency === 'ore' ? oreHost : creditHost).append(card)
    bindHold(button, () => {
      const ok = buy(id)
      if (ok) {
        playBuy()
        buzz(12)
        live.textContent = `${spec.name} upgraded.`
      }
      return ok
    })
  }

  const claims = new Map<BodyId, ClaimRefs>()
  const claimHost = must<HTMLElement>(consoleEl, '[data-field="claims"]')
  for (const body of bodies) {
    const card = document.createElement('article')
    card.className = 'claim'
    card.innerHTML = `
      <div class="claim-art">${asteroidMarkup(body.id, body.hue, false)}</div>
      <div class="meta">
        <p class="ribbon" hidden>Next</p>
        <h3></h3>
        <p class="yield"></p>
        <p class="blurb"></p>
      </div>
      <button type="button" class="buy credits">
        <span class="buy-cost"></span>
        <span class="buy-cur"></span>
      </button>
    `
    must<HTMLElement>(card, 'h3').textContent = body.name
    must<HTMLElement>(card, '.yield').textContent = `${body.sector} · seam ×${body.yield}`
    must<HTMLElement>(card, '.blurb').textContent = body.blurb
    const button = must<HTMLButtonElement>(card, 'button')
    const refs: ClaimRefs = {
      root: card,
      ribbon: must(card, '.ribbon'),
      button,
      cost: must(card, '.buy-cost'),
      cur: must(card, '.buy-cur'),
    }
    claims.set(body.id, refs)
    claimHost.append(card)
    button.addEventListener('click', () => {
      const current = getState()
      if (current.unlocked.includes(body.id)) {
        if (park(body.id)) live.textContent = `Rig moved to ${body.name}.`
        return
      }
      if (unlock(body.id)) {
        playUnlock()
        buzz(20)
        live.textContent = `${body.name} is open.`
      }
    })
  }

  for (const button of tabButtons) {
    const id = button.dataset.tab
    const ico = button.querySelector('.tab-ico')
    if (ico && (id === 'rig' || id === 'claims' || id === 'survey')) ico.innerHTML = iconSvg[id]
    button.addEventListener('click', () => {
      if (id === 'rig' || id === 'claims' || id === 'survey') selectTab(id)
    })
  }

  let tab: 'rig' | 'claims' | 'survey' = 'rig'
  function selectTab(next: 'rig' | 'claims' | 'survey') {
    tab = next
    for (const button of tabButtons) {
      button.setAttribute('aria-selected', button.dataset.tab === tab ? 'true' : 'false')
    }
    for (const panel of panels) panel.hidden = panel.dataset.panel !== tab
  }

  let paintedBody = ''
  let logSig = ''
  let soundDrawn: boolean | null = null

  function syncSound() {
    const on = soundEnabled()
    if (soundDrawn === on) return
    soundDrawn = on
    soundButton.innerHTML = iconSvg[on ? 'soundOn' : 'soundOff']
    soundButton.setAttribute('aria-label', on ? 'Mute tap sounds' : 'Unmute tap sounds')
    soundButton.setAttribute('aria-pressed', String(on))
  }

  function render() {
    const state = getState()
    const body = bodyById(state.activeBody)
    const flow = flowPerSec(state)
    const goalNow = nextGoal(state)
    const goalReady = goalNow.have + 1e-6 >= goalNow.cost && Number.isFinite(goalNow.cost)

    where.textContent = `${body.sector} · ${body.name}`
    oreValue.textContent = formatNumber(state.ore)
    creditValue.textContent = formatNumber(state.credits)
    oreRate.textContent = signedRate(flow.ore)
    creditRate.textContent = signedRate(flow.credits)
    orePill.classList.toggle('is-down', flow.ore < -0.001)

    if (paintedBody !== body.id) {
      paintedBody = body.id
      art.innerHTML = asteroidMarkup(body.id, body.hue, true)
    }
    rockName.textContent = body.name
    rockYield.textContent = `Seam ×${body.yield}`
    rock.setAttribute('aria-label', `Mine ${body.name}. ${formatNumber(orePerTap(state))} ore per tap.`)
    rock.classList.toggle('is-fresh', state.taps === 0 && state.totalOre === 0)
    status.textContent = statusLine(state)

    goal.dataset.currency = goalNow.currency
    goalKicker.textContent = goalReady ? 'Ready' : 'Next'
    goalLabel.textContent = goalNow.label
    goalFrac.textContent = `${formatNumber(Math.max(0, goalNow.have))}/${formatNumber(goalNow.cost)}`
    const pct = goalNow.cost <= 0 ? 1 : Math.max(0, Math.min(1, goalNow.have / goalNow.cost))
    goalFill.style.width = `${(pct * 100).toFixed(1)}%`
    rigDot.hidden = !(goalReady && goalNow.type === 'upgrade')
    claimsDot.hidden = !(goalReady && goalNow.type === 'body')

    for (const id of upgradeOrder) {
      const card = cards.get(id)
      if (!card) continue
      const next = goalNow.type === 'upgrade' && goalNow.id === id
      const locked = isLocked(state, id)
      const ready = canAfford(state, id)
      card.root.classList.toggle('is-next', next)
      card.ribbon.hidden = !next
      card.level.textContent = levelLabel(id, state.levels[id])
      card.effect.textContent = upgradeEffect(state, id)
      card.button.classList.toggle('is-ready', ready)
      card.button.setAttribute('aria-disabled', ready ? 'false' : 'true')
      if (locked) {
        card.cost.textContent = 'Locked'
        card.cur.textContent = 'Refinery'
      } else {
        card.cost.textContent = formatNumber(upgradeCost(id, state.levels[id]))
        card.cur.textContent = upgrades[id].currency === 'ore' ? 'Ore' : 'Credits'
      }
      card.button.setAttribute(
        'aria-label',
        `${upgrades[id].name}, ${card.cost.textContent} ${card.cur.textContent}`,
      )
    }

    for (const bodyDef of bodies) {
      const card = claims.get(bodyDef.id)
      if (!card) continue
      const parked = state.activeBody === bodyDef.id
      const open = state.unlocked.includes(bodyDef.id)
      const affordable = state.credits + 1e-6 >= bodyDef.cost
      const next = goalNow.type === 'body' && goalNow.id === bodyDef.id
      card.root.classList.toggle('is-parked', parked)
      card.root.classList.toggle('is-next', next)
      card.ribbon.hidden = !next
      card.button.classList.toggle('is-ready', !parked && (open || affordable))
      if (parked) {
        card.cost.textContent = 'Parked'
        card.cur.textContent = 'Rig'
      } else if (open) {
        card.cost.textContent = 'Park'
        card.cur.textContent = 'Rig'
      } else {
        card.cost.textContent = formatNumber(bodyDef.cost)
        card.cur.textContent = 'Credits'
      }
      card.button.setAttribute('aria-label', `${bodyDef.name}. ${card.cost.textContent} ${card.cur.textContent}`)
    }

    const signature = state.log.join('\n')
    if (signature !== logSig) {
      logSig = signature
      logList.replaceChildren()
      const lines = state.log.length > 0 ? state.log : ['No entries yet.']
      for (const line of lines) {
        const item = document.createElement('li')
        item.textContent = line
        logList.append(item)
      }
    }

    const stats: Record<string, string> = {
      hauled: formatNumber(state.totalOre),
      minted: formatNumber(state.totalCredits),
      cracked: formatNumber(state.oreCracked),
      taps: formatNumber(state.taps),
      time: formatDuration(state.totalMs),
      drones: String(state.levels.drone),
      drill: levelLabel('drill', state.levels.drill),
      seam: `×${body.yield}`,
    }
    for (const [key, value] of Object.entries(stats)) {
      const node = statNodes.get(key)
      if (node) node.textContent = value
    }

    syncSound()
    syncModal(state)
  }

  function syncModal(state: ReturnType<typeof getState>) {
    if (modal.dataset.kind === 'reset') return
    if (!state.pending) {
      if (modal.dataset.kind === 'welcome') closeModal()
      return
    }
    if (modal.dataset.kind !== 'welcome') {
      modal.dataset.kind = 'welcome'
      modal.hidden = false
      sheet.innerHTML = `
        <p class="kicker">Signal restored</p>
        <h2 id="modal-title">Welcome back</h2>
        <p class="away" data-field="away"></p>
        <p class="cap" data-field="cap" hidden></p>
        <div class="haul">
          <p class="haul-row ore" data-row="ore"><span>Drones hauled</span><strong data-field="haul-ore"></strong></p>
          <p class="haul-row" data-row="cracked"><span>Refinery burned</span><strong data-field="haul-cracked"></strong></p>
          <p class="haul-row credits" data-row="credits"><span>Credits minted</span><strong data-field="haul-credits"></strong></p>
        </div>
        <p class="quiet">Already applied to the claim.</p>
        <button type="button" class="primary" data-act="continue">Keep working</button>
      `
      sheet.querySelector('button')?.focus()
    }
    const pending = state.pending
    must<HTMLElement>(sheet, '[data-field="away"]').textContent = pending.capped
      ? `You were away ${formatDuration(pending.awayMs)}.`
      : `You were away for ${formatDuration(pending.awayMs)}.`
    const cap = must<HTMLElement>(sheet, '[data-field="cap"]')
    cap.hidden = !pending.capped
    cap.textContent = `Unmanned work banks ${timing.offlineCapHours} hours, then waits. Counted ${formatDuration(pending.countedMs)}.`
    must<HTMLElement>(sheet, '[data-row="ore"]').hidden = pending.produced < 0.5
    must<HTMLElement>(sheet, '[data-row="cracked"]').hidden = pending.cracked < 0.5
    must<HTMLElement>(sheet, '[data-row="credits"]').hidden = pending.credits < 0.05
    must<HTMLElement>(sheet, '[data-field="haul-ore"]').textContent = `+${formatNumber(pending.produced)}`
    must<HTMLElement>(sheet, '[data-field="haul-cracked"]').textContent = `${formatNumber(pending.cracked)} ore`
    must<HTMLElement>(sheet, '[data-field="haul-credits"]').textContent = `+${formatNumber(pending.credits)}`
  }

  function closeModal() {
    modal.hidden = true
    delete modal.dataset.kind
    sheet.innerHTML = ''
  }

  function openReset() {
    modal.dataset.kind = 'reset'
    modal.hidden = false
    sheet.innerHTML = `
      <p class="kicker danger-kicker">Danger</p>
      <h2 id="modal-title">Scrap this claim?</h2>
      <p class="away">Ore, credits, drones, and opened claims are wiped from this browser. The belt will still be here.</p>
      <div class="modal-actions">
        <button type="button" class="ghost" data-act="cancel">Keep working</button>
        <button type="button" class="danger" data-act="scrap">Scrap claim</button>
      </div>
    `
    sheet.querySelector<HTMLButtonElement>('[data-act="cancel"]')?.focus()
  }

  sheet.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-act]') : null
    if (!(target instanceof HTMLElement)) return
    if (target.dataset.act === 'continue') dismissPending()
    if (target.dataset.act === 'cancel') closeModal()
    if (target.dataset.act === 'scrap') {
      closeModal()
      resetClaim()
      live.textContent = 'Claim scrapped. The shard is cold again.'
    }
  })

  must<HTMLButtonElement>(consoleEl, '[data-action="scrap"]').addEventListener('click', openReset)

  function buzz(ms: number) {
    if (reduced) return
    if (typeof navigator.vibrate === 'function') navigator.vibrate(ms)
  }

  function kick(element: HTMLElement) {
    element.classList.remove('is-hit')
    void element.offsetWidth
    element.classList.add('is-hit')
  }

  function spawn(x: number, y: number, text: string) {
    const node = document.createElement('span')
    node.className = 'floater'
    node.textContent = text
    const drift = reduced ? 0 : Math.random() * 24 - 12
    node.style.left = `${x + drift}px`
    node.style.top = `${y}px`
    floats.append(node)
    const remove = () => node.remove()
    node.addEventListener('animationend', remove)
    window.setTimeout(remove, 900)
    while (floats.childElementCount > 24) floats.firstElementChild?.remove()
  }

  function mineAt(x: number, y: number) {
    if (!modal.hidden) return
    const gain = mine()
    spawn(x, y, `+${formatNumber(gain)}`)
    kick(rock)
    orePill.classList.remove('is-bump')
    void orePill.offsetWidth
    orePill.classList.add('is-bump')
    playTap()
    buzz(8)
  }

  rock.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    const rect = stage.getBoundingClientRect()
    mineAt(event.clientX - rect.left, event.clientY - rect.top)
  })
  rock.addEventListener('contextmenu', (event) => event.preventDefault())

  soundButton.addEventListener('click', () => {
    setSound(!soundEnabled())
    syncSound()
  })

  let deferred: InstallPrompt | null = null
  async function promptInstall() {
    if (!deferred) return
    await deferred.prompt()
    deferred = null
    installButton.hidden = true
    surveyInstall.hidden = true
  }
  installButton.addEventListener('click', () => void promptInstall())
  surveyInstall.addEventListener('click', () => void promptInstall())
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallPrompt
    installButton.hidden = false
    surveyInstall.hidden = false
  })
  window.addEventListener('appinstalled', () => {
    installButton.hidden = true
    surveyInstall.hidden = true
    deferred = null
  })

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (modal.dataset.kind === 'welcome') dismissPending()
      else if (modal.dataset.kind === 'reset') closeModal()
      return
    }
    if (event.key !== ' ' && event.key !== 'Enter') return
    if (event.key === 'Enter' && event.repeat) return
    if (!modal.hidden) return
    const target = event.target instanceof HTMLElement ? event.target : null
    if (target?.closest('button, a') && !target.closest('[data-action="mine"]')) return
    event.preventDefault()
    const rockRect = rock.getBoundingClientRect()
    const stageRect = stage.getBoundingClientRect()
    mineAt(
      rockRect.left + rockRect.width / 2 - stageRect.left,
      rockRect.top + rockRect.height * 0.42 - stageRect.top,
    )
  })

  subscribe(() => render())
  render()

  window.setInterval(() => {
    if (!document.hidden) tick()
  }, timing.tickMs)
  window.setInterval(() => {
    if (!document.hidden) flush()
  }, timing.saveEveryMs)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flush()
      return
    }
    tick()
  })
  window.addEventListener('pagehide', () => flush())
}

function bindHold(button: HTMLButtonElement, act: () => boolean) {
  let delay = 0
  let repeat = 0
  let fromPointer = false
  const clearTimers = () => {
    window.clearTimeout(delay)
    window.clearInterval(repeat)
    delay = 0
    repeat = 0
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
  }
  const onUp = () => {
    clearTimers()
    window.setTimeout(() => {
      fromPointer = false
    }, 0)
  }
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    fromPointer = true
    event.preventDefault()
    clearTimers()
    act()
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    delay = window.setTimeout(() => {
      repeat = window.setInterval(() => {
        if (!act()) clearTimers()
      }, 90)
    }, 280)
  })
  // Enter on a focused button fires click and not pointerdown.
  // A finger already bought on pointerdown, so that click is ignored.
  button.addEventListener('click', () => {
    if (fromPointer) {
      fromPointer = false
      return
    }
    act()
  })
  button.addEventListener('contextmenu', (event) => event.preventDefault())
}
