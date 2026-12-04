// CSS-класс с цветом типа шага (см. styles/layout/lessonView.css → .lv-type--*)
const STEP_TYPE_ALIASES: Record<string, string> = {
    document: 'document',
    doc: 'document',
    video: 'video',
    test: 'test',
    practical: 'practical',
    practica: 'practical',
    link: 'link',
    forum: 'forum'
};

export const stepTypeClass = (name?: string | null) => `lv-type--${(name && STEP_TYPE_ALIASES[name]) || 'default'}`;
