import type { ComponentType } from 'react';

// One lazy registry for backend route resolution and sidebar availability metadata.
// Reading the names never invokes a loader. Keep all historical component names.
export const pageModules = import.meta.glob<{ default: ComponentType<object> }>(
    ['../presentation/pages/**/*.tsx', '../presentation/components/admin/**/*.tsx'],
    { eager: false },
);

export const registeredPageNames = Object.keys(pageModules).flatMap((filePath) => {
    const match = filePath.match(/\/([^/]+)\.tsx$/);
    return match ? [match[1]] : [];
});
