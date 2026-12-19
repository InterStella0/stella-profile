import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  ActionIcon,
  AppShell,
  Burger,
  Center,
  Divider,
  Group,
  Loader,
  NavLink,
  ScrollArea,
  Text,
  Tooltip,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconBriefcase,
  IconCoffee,
  IconExternalLink,
  IconFileCv,
  IconHeartHandshake,
  IconLayoutGrid,
  IconLogout,
  IconMoon,
  IconPhoto,
  IconSchool,
  IconSparkles,
  IconSticker,
  IconSun,
  IconUser,
} from '@tabler/icons-react';
import { api, notifyError, setUnauthorizedHandler } from './api.js';
import { SessionContext } from './data.jsx';
import Login from './pages/Login.jsx';
import Profile from './pages/Profile.jsx';
import Projects from './pages/Projects.jsx';
import Experience from './pages/Experience.jsx';
import Education from './pages/Education.jsx';
import Activities from './pages/Activities.jsx';
import Skills from './pages/Skills.jsx';
import Decorations from './pages/Decorations.jsx';
import Supporters from './pages/Supporters.jsx';
import Media from './pages/Media.jsx';

const NAV = [
  {
    group: 'Site content',
    items: [
      { to: '/profile', label: 'Profile & links', icon: IconUser, element: <Profile /> },
      { to: '/projects', label: 'Projects', icon: IconLayoutGrid, element: <Projects /> },
      { to: '/experience', label: 'Experience', icon: IconBriefcase, element: <Experience /> },
      { to: '/education', label: 'Education', icon: IconSchool, element: <Education /> },
      { to: '/activities', label: 'Activities', icon: IconHeartHandshake, element: <Activities /> },
      { to: '/skills', label: 'Skills, languages & hobbies', icon: IconSparkles, element: <Skills /> },
      { to: '/decorations', label: 'Stickers', icon: IconSticker, element: <Decorations /> },
    ],
  },
  {
    group: 'More',
    items: [
      { to: '/supporters', label: 'Supporters', icon: IconCoffee, element: <Supporters /> },
      { to: '/media', label: 'Media library', icon: IconPhoto, element: <Media /> },
    ],
  },
];

export default function App() {
  const [session, setSession] = useState(undefined); // undefined: checking, null: logged out

  const loadSession = useCallback(async () => {
    try {
      setSession(await api.get('/session'));
    } catch (e) {
      if (e.status !== 401) notifyError(e, 'Could not reach the admin API');
      setSession(null);
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setSession(null));
    loadSession();
  }, [loadSession]);

  if (session === undefined) {
    return (
      <Center h="100vh">
        <Loader />
      </Center>
    );
  }
  if (session === null) return <Login onLoggedIn={loadSession} />;

  return (
    <SessionContext.Provider value={session}>
      <Shell onLogout={() => setSession(null)} />
    </SessionContext.Provider>
  );
}

function ColorSchemeToggle() {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  return (
    <Tooltip label={computed === 'dark' ? 'Light mode' : 'Dark mode'} withArrow>
      <ActionIcon
        variant="default"
        size="lg"
        aria-label="Toggle color scheme"
        onClick={() => setColorScheme(computed === 'dark' ? 'light' : 'dark')}
      >
        {computed === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
      </ActionIcon>
    </Tooltip>
  );
}

function Shell({ onLogout }) {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname } = useLocation();

  useEffect(close, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const logout = async () => {
    try {
      await api.post('/logout');
    } catch {
      /* the session is dropped below either way */
    }
    onLogout();
  };

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={{ base: 'sm', sm: 'lg' }}
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" aria-label="Menu" />
            <Text fw={800} size="lg">
              ✦ <Text span c="pink" inherit>admin</Text>
            </Text>
          </Group>
          <Group gap="xs">
            <Tooltip label="Open the site in a new tab" withArrow>
              <ActionIcon component="a" href="/" target="_blank" variant="default" size="lg" aria-label="View site">
                <IconExternalLink size={18} />
              </ActionIcon>
            </Tooltip>
            <ColorSchemeToggle />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <AppShell.Section grow component={ScrollArea}>
          {NAV.map((g) => (
            <div key={g.group}>
              <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="sm" pt="sm" pb={4}>
                {g.group}
              </Text>
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  component={Link}
                  to={item.to}
                  label={item.label}
                  leftSection={<item.icon size={18} stroke={1.7} />}
                  active={pathname.startsWith(item.to)}
                  variant="light"
                  className="nav-link"
                />
              ))}
            </div>
          ))}
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" px="sm" pt="sm" pb={4}>
            Tools
          </Text>
          <NavLink
            component="a"
            href="/cv"
            label="CV generator"
            leftSection={<IconFileCv size={18} stroke={1.7} />}
            rightSection={<IconExternalLink size={14} />}
            className="nav-link"
          />
        </AppShell.Section>
        <AppShell.Section>
          <Divider my="xs" />
          <NavLink
            component="button"
            onClick={logout}
            label="Log out"
            leftSection={<IconLogout size={18} stroke={1.7} />}
            className="nav-link"
          />
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <div className="page">
          <Routes>
            <Route path="/" element={<Navigate to="/projects" replace />} />
            <Route path="/login" element={<AfterLogin />} />
            {NAV.flatMap((g) => g.items).map((item) => (
              <Route key={item.to} path={item.to} element={item.element} />
            ))}
            <Route path="*" element={<Navigate to="/projects" replace />} />
          </Routes>
        </div>
      </AppShell.Main>
    </AppShell>
  );
}

/** /admin/login while logged in: go where the login was meant to lead (e.g. /cv). */
function AfterLogin() {
  const next = safeNext(new URLSearchParams(useLocation().search).get('next'));
  useEffect(() => {
    if (next && !next.startsWith('/admin')) window.location.replace(next);
  }, [next]);
  if (next && !next.startsWith('/admin')) return null;
  return <Navigate to={next ? next.replace(/^\/admin/, '') || '/' : '/projects'} replace />;
}

/** Only same-site paths, so ?next= can't send you to another site. */
export function safeNext(next) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : null;
}
