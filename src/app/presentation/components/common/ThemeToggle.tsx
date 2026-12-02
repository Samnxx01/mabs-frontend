import React from 'react';
import { useTema } from '@/app/hooks/useTema';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ThemeToggle(): React.ReactElement {
    const { theme, toggleTheme } = useTema();

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 hover:bg-accent transition-colors"
            aria-label="Cambiar tema"
        >
            {theme === 'light' ? (
                <Moon className="h-5 w-5 text-foreground" />
            ) : (
                <Sun className="h-5 w-5 text-foreground" />
            )}
        </Button>
    );
}
