// The opening plays on a fresh visit and after a hard refresh (Ctrl+Shift+R, Ctrl+F5, Cmd+Shift+R),
// but not after a normal refresh. Browsers don't say which kind of reload happened, so we look at
// how the site's own script arrived this time: a normal reload takes it from the cache (or
// revalidates it with a tiny 304 reply), while a hard reload downloads the whole file again.
export function shouldPlayIntro(scriptUrl, perf = globalThis.performance) {
  try {
    const navigation = perf?.getEntriesByType?.('navigation')?.[0]
    if (!navigation || navigation.type !== 'reload') return true

    const script = perf.getEntriesByName(scriptUrl)?.[0]
    // No timing data (older browsers): treat it as a normal refresh.
    if (!script || !script.encodedBodySize) return false
    return script.transferSize > script.encodedBodySize
  } catch {
    return true
  }
}
