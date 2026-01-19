import packageJSON from '../package.json';

export function toi18n(key: string): string {
    return `i18n:${packageJSON.name}.${key}`;
}