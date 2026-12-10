import logo from '../assets/logo-full.svg';

/** The Zentask logo with the wordmark. */
export function Logo({height = 28}: {height?: number}) {
  return <img src={logo} alt="Zentask" height={height} style={{display: 'block', width: 'auto'}} />;
}
