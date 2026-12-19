import { Group, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import {
  IconBrandYoutube,
  IconCat,
  IconCode,
  IconDeviceGamepad2,
  IconLanguage,
  IconMoodSmile,
  IconPalette,
  IconScissors,
  IconTags,
} from '@tabler/icons-react';
import { options, useResource, useSession } from '../data.jsx';
import { InlineList, PageHeader, SectionCard } from '../components/lists.jsx';

const TAG_INFO = {
  software: ['Software', 'Apps, shown as small badges (PS, AI, QGIS)'],
  tools: ['Tools', 'Developer tools and databases (Git, Docker, PostgreSQL)'],
  design: ['Design', null],
  traits: ['Traits', null],
};
const RATED_INFO = { coding: 'Coding languages', frameworks: 'Frameworks' };

// Must match the icon map in src/components/Resume.jsx (the site uses lucide's names).
const HOBBY_ICONS = {
  Code: IconCode,
  Youtube: IconBrandYoutube,
  Palette: IconPalette,
  Gamepad2: IconDeviceGamepad2,
  Cat: IconCat,
  Scissors: IconScissors,
};
const hobbyIcon = (name) => {
  const Icon = HOBBY_ICONS[name];
  return Icon ? <Icon size={16} /> : null;
};

export default function Skills() {
  const { enums } = useSession();
  const tags = useResource('skill-tags');
  const rated = useResource('rated-skills');
  const languages = useResource('languages');
  const hobbies = useResource('hobbies');

  const levelOptions = options(enums.skillLevel);
  const hobbyOptions = enums.hobbyIcon.map((v) => ({ value: v, label: v }));

  return (
    <>
      <PageHeader
        title="Skills, languages & hobbies"
        description="Everything in the Skills panel. Edit in place: text saves when you leave the field (or press Enter), dropdowns save right away. Drag to reorder."
      />
      <Stack gap="xl">
        <div>
          <Group gap="xs" mb="sm">
            <IconCode size={20} />
            <Title order={3}>Rated skills</Title>
          </Group>
          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
            {enums.ratedSkillCategory.map((cat) => (
              <SectionCard key={cat} title={RATED_INFO[cat] || cat}>
                <InlineList
                  res={rated}
                  group={{ field: 'category', value: cat }}
                  label={(s) => s.name}
                  columns={[
                    { name: 'name', placeholder: 'Name', flex: 1 },
                    { name: 'level', type: 'select', options: levelOptions, width: 140 },
                    { name: 'percent', type: 'number', min: 0, max: 100, suffix: '%', width: 84, default: 50 },
                  ]}
                />
              </SectionCard>
            ))}
          </SimpleGrid>
        </div>

        <div>
          <Group gap="xs" mb="sm">
            <IconTags size={20} />
            <Title order={3}>Skill tags</Title>
          </Group>
          <SimpleGrid cols={{ base: 1, md: 2, xl: 4 }} spacing="lg">
            {enums.skillTagCategory.map((cat) => (
              <SectionCard key={cat} title={TAG_INFO[cat]?.[0] || cat} description={TAG_INFO[cat]?.[1]}>
                <InlineList
                  res={tags}
                  group={{ field: 'category', value: cat }}
                  label={(t) => t.name}
                  columns={[{ name: 'name', placeholder: 'New tag' }]}
                />
              </SectionCard>
            ))}
          </SimpleGrid>
        </div>

        <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
          <SectionCard title="Languages" icon={<IconLanguage size={18} />}>
            <InlineList
              res={languages}
              label={(l) => l.name}
              columns={[
                { name: 'name', placeholder: 'Language' },
                { name: 'level', placeholder: 'Level, e.g. Fluent' },
              ]}
            />
          </SectionCard>
          <SectionCard title="Hobbies" icon={<IconMoodSmile size={18} />}>
            <InlineList
              res={hobbies}
              label={(h) => h.label}
              columns={[
                {
                  name: 'icon',
                  type: 'select',
                  options: hobbyOptions,
                  width: 150,
                  leftSection: hobbyIcon,
                  renderOption: ({ option }) => (
                    <Group gap="xs">
                      {hobbyIcon(option.value)}
                      <Text size="sm">{option.label}</Text>
                    </Group>
                  ),
                },
                { name: 'label', placeholder: 'Hobby' },
              ]}
            />
          </SectionCard>
        </SimpleGrid>
      </Stack>
    </>
  );
}
