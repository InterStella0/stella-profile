import { useState } from 'react';
import { Alert, Button, Center, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';
import { api } from '../api.js';

export default function Login({ onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/login', { username, password });
      // ?next=/cv (from the CV page's gate) leaves the admin; anything else stays in it.
      const next = new URLSearchParams(window.location.search).get('next');
      if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/admin')) {
        window.location.replace(next);
        return;
      }
      await onLoggedIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Center mih="100vh" p="md" className="login-bg">
      <Paper withBorder shadow="md" radius="lg" p="xl" w="100%" maw={380}>
        <form onSubmit={submit}>
          <Stack>
            <div>
              <Title order={2}>
                ✦ <Text span c="pink" inherit>admin</Text>
              </Title>
              <Text c="dimmed" size="sm">
                Log in to edit your site.
              </Text>
            </div>
            {error && (
              <Alert color="red" icon={<IconAlertCircle size={18} />} p="xs">
                {error}
              </Alert>
            )}
            <TextInput
              label="Username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.currentTarget.value)}
              required
              autoFocus
            />
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              required
            />
            <Button type="submit" loading={busy} fullWidth mt="xs">
              Log in
            </Button>
          </Stack>
        </form>
      </Paper>
    </Center>
  );
}
