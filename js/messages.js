const KEYS = [
    'valueMissing', 'tooShort', 'tooLong', 'rangeUnderflow', 'rangeOverflow',
    'stepMismatch', 'patternMismatch', 'typeMismatch', 'badInput',
];
function describe(key, field) {
    const isSelect = field instanceof HTMLSelectElement;
    switch (key) {
        case 'valueMissing':
            return field.dataset.requiredMessage ?? 'Заповніть це поле';
        case 'tooShort':
            return isSelect ? '' : `Введіть щонайменше ${field.minLength} символів`;
        case 'tooLong':
            return isSelect ? '' : `Введіть не більше ${field.maxLength} символів`;
        case 'rangeUnderflow':
            return field instanceof HTMLInputElement ? `Значення має бути не менше ${field.min}` : '';
        case 'rangeOverflow':
            return field instanceof HTMLInputElement ? `Значення має бути не більше ${field.max}` : '';
        case 'stepMismatch':
            return field instanceof HTMLInputElement ? `Введіть значення з кроком ${field.step}` : '';
        case 'patternMismatch':
            return field.dataset.patternMessage ?? 'Значення не відповідає потрібному формату';
        case 'typeMismatch':
            return field.type === 'email'
                ? 'Введіть адресу у форматі name@example.com'
                : 'Введіть значення у правильному форматі';
        case 'badInput':
            return 'Введіть число';
        default: {
            const unreachable = key;
            throw new Error(`Невідомий вид помилки ${String(unreachable)}`);
        }
    }
}
export function getNativeMessage(field) {
    const failed = KEYS.find((key) => field.validity[key]);
    return failed === undefined ? '' : describe(failed, field);
}
//# sourceMappingURL=messages.js.map