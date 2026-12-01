import { Component } from 'react'
import type { ReactNode } from 'react'
import { rehearsalKey, useOnRamp, workspaceKey } from '../state/store'

export class WorkspaceRecovery extends Component<{children:ReactNode},{failed:boolean;confirm:boolean}> {
  state={failed:false,confirm:false}
  static getDerivedStateFromError(){return {failed:true,confirm:false}}
  restart=()=>{
    if(!this.state.confirm){this.setState({confirm:true});return}
    try {
      if(sessionStorage.getItem('onramp:before-rehearsal')){
        for(const key of ['onramp:before-rehearsal','onramp:rehearsal',rehearsalKey])sessionStorage.removeItem(key)
      }else localStorage.removeItem(workspaceKey)
    } catch {useOnRamp.getState().resetDemo()}
    location.hash='/';location.reload()
  }
  render(){
    if(!this.state.failed)return this.props.children
    return <main className="paper shell-content"><h1>This copy couldn’t open.</h1>
      <p>Save the data before starting over. Your other browsers and downloaded files won’t change.</p>
      <div className="book-actions"><button onClick={()=>useOnRamp.getState().exportState()}>Save workspace JSON</button>
      <button onClick={this.restart}>{this.state.confirm?'Confirm restart':'Restart this copy'}</button></div></main>
  }
}
