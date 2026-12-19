import { useEffect, useState } from 'react';
import { Badge, Button, Card, Grid, Group, Stack, Text, Title, Transition } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useHotkeys } from '@mantine/hooks';
import { IconBrandDiscord, IconBrandGithub, IconCoffee, IconDeviceFloppy, IconLink, IconLock } from '@tabler/icons-react';
import { api, notifySaved } from '../api.js';
import { options, useFetch, useResource, useSession } from '../data.jsx';
import { FormField, fromFormValues, showErrors, toFormValues } from '../components/forms.jsx';
import { InlineList, Loading, PageHeader, SectionCard } from '../components/lists.jsx';

const PUBLIC_FIELDS = [
  { name: 'name', label: 'Display name', required: true, description: 'The name the site shows' },
  { name: 'tagline', label: 'Tagline', required: true, placeholder: 'fullstack & creative developer' },
  { name: 'bio', label: 'Short bio', type: 'textarea', required: true, minRows: 2 },
  { name: 'long_bio', label: 'About text', type: 'textarea', required: true, minRows: 5, description: 'Blank lines split paragraphs. /cv uses it too, unless CV profile is set' },
  { name: 'dob', label: 'Date of birth', required: true, placeholder: '26th June 2000' },
  { name: 'nationality', label: 'Nationality', required: true },
  { name: 'location', label: 'Location', placeholder: 'Kuala Lumpur, Malaysia' },
  { name: 'email', label: 'Contact email' },
];
const PHOTO_FIELDS = [
  { name: 'photo_hero', label: 'Hero photo', type: 'image', required: true, description: 'Top of the front page' },
  { name: 'photo_about', label: 'About photo', type: 'image', required: true, description: 'The About section' },
];
const PRIVATE_FIELDS = [
  { name: 'legal_name', label: 'Legal name', description: 'Your real name for /cv (the site keeps the display name)' },
  { name: 'phone', label: 'Phone', placeholder: '+60 12-345 6789', description: 'Only /cv’s contact row shows it' },
  { name: 'photo_cv', label: 'CV photo', type: 'image', description: 'A more formal photo for /cv' },
  { name: 'cv_profile', label: 'CV profile', type: 'textarea', minRows: 4, description: 'Replaces the About text on /cv. Blank lines split paragraphs; the one-page resume uses the first one' },
];
const ALL_FIELDS = [...PUBLIC_FIELDS, ...PHOTO_FIELDS, ...PRIVATE_FIELDS];

const SOCIAL_ICONS = { github: IconBrandGithub, discord: IconBrandDiscord, kofi: IconCoffee };
const socialIcon = (key) => {
  const Icon = SOCIAL_ICONS[key] || IconLink;
  return <Icon size={16} />;
};

export default function Profile() {
  const session = useSession();
  const personal = useFetch('/personal');
  const links = useResource('social-links');
  const form = useForm({ initialValues: toFormValues(ALL_FIELDS, {}) });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!personal.data) return;
    const values = toFormValues(ALL_FIELDS, personal.data);
    form.setInitialValues(values);
    form.setValues(values);
  }, [personal.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (saving || !form.isDirty()) return;
    setSaving(true);
    try {
      const row = await api.put('/personal', fromFormValues(ALL_FIELDS, form.values));
      personal.setData(row);
      form.clearErrors();
      notifySaved('Profile saved');
    } catch (e) {
      showErrors(form, e);
    } finally {
      setSaving(false);
    }
  };
  useHotkeys([['mod+S', save]], []);

  if (personal.error) return <Loading error={personal.error} onRetry={personal.reload} />;
  if (personal.data === undefined) return <Loading />;
  const dirty = form.isDirty();

  return (
    <>
      <PageHeader title="Profile & links" description="Who you are on the site, plus details only the CV page uses." />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <Grid gutter="lg">
          <Grid.Col span={{ base: 12, lg: 7 }}>
            <Card withBorder radius="md" padding="lg">
              <Title order={4} mb="md">
                On the site
              </Title>
              <Stack gap="md">
                {PUBLIC_FIELDS.slice(0, 4).map((f) => (
                  <FormField key={f.name} field={f} form={form} />
                ))}
                <Group grow align="flex-start">
                  {PUBLIC_FIELDS.slice(4, 6).map((f) => (
                    <FormField key={f.name} field={f} form={form} />
                  ))}
                </Group>
                <Group grow align="flex-start">
                  {PUBLIC_FIELDS.slice(6).map((f) => (
                    <FormField key={f.name} field={f} form={form} />
                  ))}
                </Group>
              </Stack>
            </Card>
          </Grid.Col>
          <Grid.Col span={{ base: 12, lg: 5 }}>
            <Stack gap="lg">
              <Card withBorder radius="md" padding="lg">
                <Title order={4} mb="md">
                  Photos
                </Title>
                <Stack gap="md">
                  {PHOTO_FIELDS.map((f) => (
                    <FormField key={f.name} field={f} form={form} />
                  ))}
                </Stack>
              </Card>
              <Card withBorder radius="md" padding="lg" className="private-card">
                <Group gap="xs" mb={4}>
                  <IconLock size={18} />
                  <Title order={4}>CV only</Title>
                  <Badge variant="light" color="gray" size="sm">
                    private
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed" mb="md">
                  Never sent to the public site; only the admin-only /cv page reads these.
                </Text>
                <Stack gap="md">
                  {PRIVATE_FIELDS.map((f) => (
                    <FormField key={f.name} field={f} form={form} />
                  ))}
                </Stack>
              </Card>
            </Stack>
          </Grid.Col>
        </Grid>

        <Transition mounted={dirty} transition="slide-up">
          {(styles) => (
            <div className="save-bar" style={styles}>
              <Text size="sm" fw={600}>
                You have unsaved changes
              </Text>
              <Group gap="xs">
                <Button variant="default" onClick={() => form.reset()}>
                  Discard
                </Button>
                <Button type="submit" loading={saving} leftSection={<IconDeviceFloppy size={16} />}>
                  Save profile
                </Button>
              </Group>
            </div>
          )}
        </Transition>
      </form>

      <SectionCard
        mt="lg"
        title="Social links"
        icon={<IconLink size={18} />}
        description="Shown in the order below; drag to reorder. Changes save as you go."
      >
        <InlineList
          res={links}
          label={(l) => l.label}
          columns={[
            {
              name: 'key',
              type: 'select',
              width: 140,
              options: options(session.enums.socialKey, { kofi: 'Ko-fi', github: 'GitHub' }),
              leftSection: socialIcon,
            },
            { name: 'label', placeholder: 'Shown text, e.g. your handle', flex: 1 },
            { name: 'href', placeholder: 'https://…', flex: 2 },
          ]}
          addLabel="Add link"
        />
      </SectionCard>
    </>
  );
}
