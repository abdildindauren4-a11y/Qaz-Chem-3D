import json
import os
import re

IDENT_RE = re.compile(r'^[A-Za-z_$][A-Za-z0-9_$]*$')

def to_js(val, indent=0, inline_num_tuples=False):
    pad = '  ' * indent
    inner_pad = '  ' * (indent + 1)
    if val is None:
        return 'null'
    if isinstance(val, bool):
        return 'true' if val else 'false'
    if isinstance(val, int):
        return str(val)
    if isinstance(val, float):
        if round(val, 6) == int(val) and abs(val) < 1e12:
            # preserve decimal if float
            return f'{val:.4f}'.rstrip('0').rstrip('.') if '.' in f'{val}' else str(val)
        s = f'{val:.4f}'.rstrip('0')
        if s.endswith('.'):
            s += '0'
        return s
    if isinstance(val, str):
        return json.dumps(val, ensure_ascii=False)
    if isinstance(val, (list, tuple)):
        if not val:
            return '[]'
        if inline_num_tuples and all(isinstance(x, (int, float, str)) for x in val) and len(val) <= 6:
            items = ', '.join(to_js(x, 0, False) for x in val)
            if len(items) <= 72:
                return f'[{items}]'
        items = [f'{inner_pad}{to_js(x, indent + 1, inline_num_tuples)}' for x in val]
        return '[\n' + ',\n'.join(items) + f',\n{pad}]'
    if isinstance(val, dict):
        if not val:
            return '{}'
        # Compact atom objects if specifically short and requested
        lines = []
        for k, v in val.items():
            key_str = k if IDENT_RE.match(str(k)) else json.dumps(str(k), ensure_ascii=False)
            lines.append(f'{inner_pad}{key_str}: {to_js(v, indent + 1, inline_num_tuples)}')
        return '{\n' + ',\n'.join(lines) + f',\n{pad}}}'
    raise TypeError(f'Unsupported type: {type(val)}')

def write_es_module(filepath, header_comment, exports_dict, inline_num_tuples=False):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    parts = [f'// {header_comment}\n']
    for export_name, data in exports_dict.items():
        js_body = to_js(data, indent=0, inline_num_tuples=inline_num_tuples)
        parts.append(f'export const {export_name} = {js_body};\n')
    content = '\n'.join(parts)
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
    line_count = content.count('\n')
    print(f'Wrote {filepath} ({line_count} lines)')
    return line_count
