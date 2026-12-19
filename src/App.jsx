import React, { useState, useEffect, useLayoutEffect } from 'react';
import Nav from './components/Nav';
import Hero from './components/Hero';
import About from './components/About';
import Resume from './components/Resume';
import Work from './components/Work';
import Supporters from './components/Supporters';
import Footer from './components/Footer';
import Book from './components/Book';
import AllProjects from './components/AllProjects';
import CVGenerator from './components/cv/CVGenerator';
import { observeReveals } from './reveal';

// Only three pages, so the path is checked directly instead of pulling in a router.
const normalize = (pathname) => pathname.replace(/\/+$/, '');
const pageOf = (pathname) => ({ '/projects': 'projects', '/cv': 'cv' })[normalize(pathname)] ?? 'home';
// The pages that switch in place: a full load would re-fetch /api/content and
// flash "loading…". Anything else (/cv, /admin) is still a normal page load.
const SITE_PAGES = { '': 'home', '/projects': 'projects' };

export default function App() {
  const [nav, setNav] = useState(() => ({ page: pageOf(window.location.pathname), inPlace: false, scrollY: null }));

  useEffect(() => {
    if (nav.page === 'cv') return undefined;

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href);
      const next = SITE_PAGES[normalize(url.pathname)];
      if (url.origin !== window.location.origin || !next) return;
      // Same page (e.g. a #section link): the browser's own hash jump is fine.
      if (normalize(url.pathname) === normalize(window.location.pathname)) return;

      e.preventDefault();
      // Remember where we were, so Back returns to the same spot.
      window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
      window.history.pushState(null, '', url.pathname + url.search + url.hash);
      setNav({ page: next, inPlace: true, scrollY: null });
    };

    const onPop = (e) => {
      const page = pageOf(window.location.pathname);
      // Back/forward between two #sections of one page needs nothing from us.
      setNav(prev => (prev.page === page ? prev : { page, inPlace: true, scrollY: e.state?.scrollY ?? null }));
    };

    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPop);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPop);
    };
  }, [nav.page === 'cv']);

  // The CV generator is its own screen: no nav, footer or scroll effects.
  if (nav.page === 'cv') return <CVGenerator />;
  // Keyed so each page change mounts fresh: its scroll, reveal and title effects rerun.
  return <Site key={nav.page} page={nav.page} inPlace={nav.inPlace} restoreY={nav.scrollY} />;
}

function Site({ page, inPlace, restoreY }) {
  const [scrolled, setScrolled] = useState(false);

  // Content renders after /api/content loads, so the browser's own jump to
  // e.g. /#work has already missed; redo it. After an in-place page change,
  // start at the top, or where we were when going Back.
  useLayoutEffect(() => {
    const hash = window.location.hash.slice(1);
    const target = hash && document.getElementById(hash);
    if (restoreY != null) window.scrollTo(0, restoreY);
    else if (target) target.scrollIntoView();
    else if (inPlace) window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    // /projects has a short header, so the nav turns solid much sooner there.
    const threshold = () => (page === 'projects' ? 380 : window.innerHeight * 0.75);
    const onScroll = () => setScrolled(window.scrollY > threshold());
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-in entrance animations (see styles/motion.css).
  useEffect(() => observeReveals(), []);

  return (
    <>
      <Nav scrolled={scrolled} page={page} />
      {page === 'projects' ? (
        <AllProjects />
      ) : (
        <>
          <Hero />
          <About />
          <Resume />
          <Work />
          <Supporters />
        </>
      )}
      <Footer />
    </>
  );
}
