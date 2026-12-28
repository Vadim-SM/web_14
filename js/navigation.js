// Перехід між каталогом і вправою зберігає явний вибір джерела.
export function withSource(path, location) {
    const source = location.searchParams.get('source');
    if (source !== 'mock' && source !== 'api')
        return path;
    const target = new URL(path, location);
    target.searchParams.set('source', source);
    return target.href;
}
export function setupNavigation(location) {
    for (const link of document.querySelectorAll('a[href="index.html"]')) {
        link.href = withSource(link.href, location);
    }
    const source = location.searchParams.get('source');
    if (source !== 'mock' && source !== 'api')
        return;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'source';
    input.value = source;
    document.querySelector('.site-header__search')?.append(input);
}
//# sourceMappingURL=navigation.js.map