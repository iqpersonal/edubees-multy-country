path = 'lib/widgets/common/tutor_profile_header.dart'
with open(path, 'r', encoding='utf-8') as f:
    c = f.read()
old = "'Avg. Rating (\\'+'$'+'{_fmtCount(reviewCount)} Reviews)'"
new = "'Avg. Rating ($" + "{_fmtCount(reviewCount)} Reviews)'"
c = c.replace(old, new)
with open(path, 'w', encoding='utf-8') as f:
    f.write(c)
print('Fixed')