"""Une style.css + efectos.css en site.css y quita las declaraciones que una regla
posterior con el MISMO selector y el MISMO contexto (@media/@supports) vuelve a fijar.
Es seguro: con igual selector gana siempre la última. No toca valores con alternativas
(dvh, -webkit-, etc.) ni !important que la posterior no tenga."""
import sys, tinycss2

FALLBACK = ('dvh', 'svh', 'lvh', '-webkit-', '-moz-', 'color-mix', 'oklch', 'lch(')

def decls(rule):
    out = []
    for d in tinycss2.parse_blocks_contents(rule.content, skip_whitespace=True, skip_comments=True):
        if d.type == 'declaration': out.append(d)
        else: return None  # anidamiento u otra cosa: no tocar
    return out

def norm(toks): return ' '.join(tinycss2.serialize(toks).split())

def process(rules, ctx, later, stats):
    """Recorre de abajo arriba; `later` = {(ctx, selector): {prop: important}}."""
    res = []
    for r in reversed(rules):
        if r.type == 'qualified-rule':
            sel = (ctx, norm(r.prelude)); ds = decls(r)
            if ds is None: res.append(r); continue
            seen = later.setdefault(sel, {}); keep = []
            for d in reversed(ds):
                val = norm(d.value)
                if d.lower_name in seen and (not d.important or seen[d.lower_name][0]) and not any(f in val or f in seen[d.lower_name][1] for f in FALLBACK):
                    stats['decl'] += 1; continue
                if d.lower_name not in seen: seen[d.lower_name] = (d.important, val)
                keep.append(d)
            keep.reverse()
            if not keep: stats['rule'] += 1; continue
            if len(keep) != len(ds):
                body = ';'.join(f"{d.name}:{tinycss2.serialize(d.value).strip()}{'!important' if d.important else ''}" for d in keep)
                r.content = tinycss2.parse_component_value_list(body)
            res.append(r)
        elif r.type == 'at-rule' and r.lower_at_keyword in ('media', 'supports') and r.content is not None:
            inner = tinycss2.parse_rule_list(r.content, skip_whitespace=False, skip_comments=False)
            sub = process(inner, ctx + ((r.lower_at_keyword, norm(r.prelude)),), later, stats)
            if not any(x.type in ('qualified-rule', 'at-rule') for x in sub): stats['rule'] += 1; continue
            r.content = tinycss2.parse_component_value_list(tinycss2.serialize(sub))
            res.append(r)
        elif r.type == 'at-rule' and r.lower_at_keyword == 'keyframes':
            k = (ctx, 'kf', norm(r.prelude))
            if k in later: stats['rule'] += 1; continue
            later[k] = {}; res.append(r)
        else:
            res.append(r)
    res.reverse(); return res

if __name__ == '__main__':
    out, *ins = sys.argv[1:]
    src = '\n'.join(f'/* ===== {i.split("/")[-1]} ===== */\n' + open(i).read() for i in ins)
    rules = tinycss2.parse_stylesheet(src, skip_whitespace=False, skip_comments=False)
    stats = {'decl': 0, 'rule': 0}
    res = process(rules, (), {}, stats)
    open(out, 'w').write(tinycss2.serialize(res))
    print(stats)
