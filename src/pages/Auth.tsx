import { useState } from 'react'
import { send } from '../api'
import { Brand, Field, FormPanel } from '../components/ui'
import type { User } from '../types'

export default function Auth({ onLogin }: { onLogin: (user: User) => void }) {
  const [register, setRegister] = useState(false)
  async function submit(data: FormData) {
    const email = String(data.get('email')).trim()
    const password = String(data.get('password'))
    if (register) await send<User>('/auth/register', 'POST', { name: String(data.get('name')).trim(), email, password })
    const session = await send<{ user: User }>('/auth/login', 'POST', { email, password })
    onLogin(session.user)
  }
  return <main className="auth-page">
    <section className="auth-info"><Brand /><div className="auth-headline"><div className="auth-visual"><span>₽</span><div className="auth-orbit one" /><div className="auth-orbit two" /><div className="auth-bars"><i/><i/><i/><i/><i/><i/></div></div><h1>Порядок<br/>в ваших финансах.</h1><p>Доходы, расходы и совместный бюджет — в одном домашнем приложении.</p></div><p className="auth-foot">Ваши данные хранятся в вашей базе HomeBudget.</p></section>
    <section className="auth-form"><div className="auth-box"><div className="mobile-brand"><Brand /></div><h2>{register ? 'Создайте аккаунт' : 'С возвращением!'}</h2><p className="muted">{register ? 'Начните вести домашнюю бухгалтерию.' : 'Войдите в личный кабинет HomeBudget.'}</p>
      <FormPanel key={String(register)} onSubmit={submit} submitLabel={register ? 'Создать аккаунт' : 'Войти'}>
        {register && <Field label="Имя"><input name="name" required maxLength={120} autoComplete="name" placeholder="Евгений" /></Field>}
        <Field label="Email"><input name="email" type="email" required autoComplete="email" placeholder="mail@example.ru" /></Field>
        <Field label="Пароль"><input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={register ? 12 : 1} maxLength={128} placeholder={register ? 'Не менее 12 символов' : 'Ваш пароль'} /></Field>
      </FormPanel>
      <p className="auth-switch">{register ? 'Уже есть аккаунт?' : 'Нет аккаунта?'} <button className="text-button" onClick={() => setRegister(!register)}>{register ? 'Войти' : 'Зарегистрироваться'}</button></p>
    </div></section>
  </main>
}
