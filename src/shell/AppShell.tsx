import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './icons'
import { groupModules, type NavModule } from './navigation'

type Props = {
  modules: readonly NavModule[]
  active: string
  onNavigate: (name: string) => void
  schools: { id: string; name: string }[]
  schoolId: string
  onSchoolChange: (id: string) => void
  onAddSchool?: () => void
  quickActions: { label: string; run: () => void }[]
  role: string
  email: string
  onSignOut: () => void
  children: ReactNode
}

export default function AppShell({ modules, active, onNavigate, schools, schoolId, onSchoolChange, onAddSchool, quickActions, role, email, onSignOut, children }: Props) {
  const groups = groupModules(modules)
  const activeGroup = groups.find(group => group.modules.some(([name]) => name === active))?.id
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [menu, setMenu] = useState<'' | 'create' | 'user'>('')
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)
  const school = schools.find(item => item.id === schoolId)
  const term = query.trim().toLowerCase()
  const results = term ? modules.filter(([name, , description]) => `${name} ${description}`.toLowerCase().includes(term)).slice(0, 8) : []

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); searchRef.current?.focus() }
      if (event.key === 'Escape') { setDrawer(false); setMenu(''); setQuery(''); searchRef.current?.blur() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (name: string) => { onNavigate(name); setDrawer(false); setMenu(''); setQuery('') }

  return <div className={['app', 'ds-app', collapsed && 'ds-collapsed', drawer && 'ds-drawer-open'].filter(Boolean).join(' ')}>
    <aside className="ds-sidebar" id="ds-sidebar">
      <div className="ds-brand">
        <span className="ds-logo" aria-hidden="true">{(school?.name || 'S').charAt(0).toUpperCase()}</span>
        <div className="ds-hide-collapsed"><b>{school?.name || 'Smart School'}</b><small>Smart School ERP</small></div>
        <button type="button" className="ds-icon-button ds-drawer-close" aria-label="Close menu" onClick={() => setDrawer(false)}><Icon name="close" /></button>
      </div>
      <div className="ds-school ds-hide-collapsed">
        <select aria-label="Select school" value={schoolId} onChange={event => onSchoolChange(event.target.value)}>
          <option value="">Select school</option>
          {schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        {onAddSchool && <button type="button" onClick={onAddSchool}>+ Add school</button>}
      </div>
      <nav aria-label="ERP modules">
        {groups.map(group => {
          const expanded = open[group.id] ?? (group.id === activeGroup || group.id === 'overview')
          return <div className="ds-group" key={group.id}>
            <button type="button" className={group.id === activeGroup ? 'ds-group-head current' : 'ds-group-head'} aria-expanded={expanded && !collapsed} title={group.label}
              onClick={() => { if (collapsed) { setCollapsed(false); setOpen(state => ({ ...state, [group.id]: true })) } else setOpen(state => ({ ...state, [group.id]: !expanded })) }}>
              <Icon name={group.icon} /><span className="ds-hide-collapsed">{group.label}</span><i className="ds-hide-collapsed"><Icon name="chevron" size={14} /></i>
            </button>
            {expanded && !collapsed && <div className="ds-group-items">
              {group.modules.map(([name, , description]) => <button type="button" key={name} title={description} aria-current={active === name ? 'page' : undefined} className={active === name ? 'ds-item active' : 'ds-item'} onClick={() => go(name)}>{name}</button>)}
            </div>}
          </div>
        })}
      </nav>
    </aside>
    <button type="button" className="ds-scrim" aria-label="Close menu" tabIndex={drawer ? 0 : -1} onClick={() => setDrawer(false)} />
    <main className="content">
      <header className="ds-topbar">
        <button type="button" className="ds-icon-button ds-menu-button" aria-label="Open menu" aria-controls="ds-sidebar" aria-expanded={drawer} onClick={() => setDrawer(true)}><Icon name="menu" /></button>
        <button type="button" className="ds-icon-button ds-collapse-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => !value)}><Icon name="panel" /></button>
        <div className="ds-title"><p>{groups.find(group => group.id === activeGroup)?.label || 'School'} / {active}</p><h1>{active}</h1></div>
        <div className="ds-search">
          <Icon name="search" size={16} />
          <input ref={searchRef} role="combobox" aria-expanded={results.length > 0} aria-controls="ds-search-results" aria-label="Search modules" placeholder="Search modules  (Ctrl+K)" value={query}
            onChange={event => { setQuery(event.target.value); setCursor(0) }}
            onKeyDown={event => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setCursor(value => Math.min(value + 1, results.length - 1)) }
              if (event.key === 'ArrowUp') { event.preventDefault(); setCursor(value => Math.max(value - 1, 0)) }
              if (event.key === 'Enter' && results[cursor]) go(results[cursor][0])
            }} />
          {term && <ul id="ds-search-results" role="listbox">
            {results.map(([name, , description], index) => <li key={name} role="option" aria-selected={index === cursor}><button type="button" onClick={() => go(name)}><b>{name}</b><small>{description}</small></button></li>)}
            {!results.length && <li className="ds-none">No modules found</li>}
          </ul>}
        </div>
        {schoolId && <div className="ds-menu">
          <button type="button" className="ds-create" aria-expanded={menu === 'create'} onClick={() => setMenu(menu === 'create' ? '' : 'create')}><Icon name="plus" size={16} /><span>Create</span></button>
          {menu === 'create' && <div className="ds-popover">{quickActions.map(action => <button type="button" key={action.label} onClick={() => { setMenu(''); action.run() }}>{action.label}</button>)}</div>}
        </div>}
        <div className="ds-menu">
          <button type="button" className="ds-avatar" aria-label="Account menu" aria-expanded={menu === 'user'} onClick={() => setMenu(menu === 'user' ? '' : 'user')}>{(email || '?').charAt(0).toUpperCase()}</button>
          {menu === 'user' && <div className="ds-popover">
            <p><b>{email}</b><small>{(role || 'member').replaceAll('_', ' ')}</small></p>
            <button type="button" onClick={() => go('Settings')}><Icon name="settings" size={16} />Settings</button>
            <button type="button" onClick={onSignOut}><Icon name="logout" size={16} />Sign out</button>
          </div>}
        </div>
      </header>
      {children}
    </main>
  </div>
}
