// Generated from canonical TypeScript by npm run types:sync; do not edit.
import { WARM_LAYOUT_FIELDS, normalizeParameters, warmLayoutCssValues } from '../../assets/core/demo-parameters.js';
const legacyFields = WARM_LAYOUT_FIELDS;
const expectedKinds = {
    surface: 'color', gradient: 'boolean', gradientEnd: 'color', gradientAngle: 'number',
    gradientMid: 'boolean', gradientMidColor: 'color', gradientMidPosition: 'number',
    gradientMid2: 'boolean', gradientMid2Color: 'color', gradientMid2Position: 'number',
    shadowColor: 'color', shadowOpacity: 'number', shadowBlur: 'number', shadowY: 'number',
    shadow2Color: 'color', shadow2Opacity: 'number', shadow2Blur: 'number',
    shadow2X: 'number', shadow2Y: 'number', shadow2Spread: 'number', shadowReversed: 'boolean'
};
const fields = legacyFields.filter(f => f.key === 'surface' || f.group === '表面渐变' || f.group === '阴影');
if (fields.length !== Object.keys(expectedKinds).length || new Set(fields.map(f => f.key)).size !== fields.length ||
    fields.some(f => !Object.hasOwn(expectedKinds, f.key) || expectedKinds[f.key] !== f.type))
    throw Error('材质参数表与类型契约不一致');
export const MATERIAL_FIELDS = Object.freeze(fields);
const defaults = Object.fromEntries(MATERIAL_FIELDS.map(f => [f.key, f.default]));
export const MATERIAL_DEFAULTS = Object.freeze(normalizeMaterial(defaults));
const warmDefaults = Object.freeze(Object.fromEntries(legacyFields.map(f => [f.key, f.default])));
export function normalizeMaterial(values, { complete = true } = {}) {
    // Legacy validator checks every key and value, and completeness when requested.
    return normalizeParameters(MATERIAL_FIELDS, values, { complete });
}
export function materialStyle(values) {
    const normalized = normalizeMaterial(values);
    const css = warmLayoutCssValues({ ...warmDefaults, ...normalized });
    const backgroundImage = css['--warm-card-gradient'], boxShadow = css['--warm-card-shadow'];
    if (typeof backgroundImage !== 'string' || typeof boxShadow !== 'string')
        throw Error('材质 CSS 生成契约不完整');
    return { backgroundColor: normalized.surface, backgroundImage, boxShadow };
}
