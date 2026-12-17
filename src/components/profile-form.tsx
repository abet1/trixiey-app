"use client";

import {useState} from "react";
import {useWorkspace} from "@/client/workspace";
import {Button,Checkbox,Input,Select} from "./ui";
import {WelcomeTour} from "./welcome-tour";

export function ProfileForm() {
  const {settings,repo,notify}=useWorkspace();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  return <>
    <form className="stack" onSubmit={async event=>{
      event.preventDefault();
      if (busy) return;
      const form=new FormData(event.currentTarget);
      const text=(key:string)=>String(form.get(key)??"").trim();
      const displayName=text("displayName"),nickname=text("nickname"),greeting=text("greeting");
      if (!displayName || !nickname) return setError("Add a name and a nickname.");
      if (greeting!=="time" && greeting!=="hello" && greeting!=="welcome") return;
      setBusy(true);
      setError("");
      try {
        await repo.save("settings",{...settings,displayName,nickname,greeting,program:text("program"),
          showMascot:form.has("showMascot"),decorativeMotion:form.has("decorativeMotion")},settings);
        notify("Profile saved");
      } catch {
        setError("Couldn’t confirm your changes. Refresh to check your profile before trying again.");
      } finally {
        setBusy(false);
      }
    }}>
      <h2 className="section-title">Your profile</h2>
      <fieldset className="stack" disabled={busy}>
        <Input label="Preferred display name" required name="displayName" maxLength={160} defaultValue={settings.displayName}/>
        <Input label="Nickname for greetings" required name="nickname" maxLength={160} defaultValue={settings.nickname}/>
        <Input label="Degree (optional)" name="program" maxLength={160} defaultValue={settings.program}/>
        <Select label="Greeting" name="greeting" defaultValue={settings.greeting}>
          <option value="time">Based on time of day</option>
          <option value="hello">Hello</option>
          <option value="welcome">Welcome back</option>
        </Select>
        <div>
          <Checkbox label="Show sunflower mascot" name="showMascot" defaultChecked={settings.showMascot}/>
          <Checkbox label="Decorative animation" name="decorativeMotion" defaultChecked={settings.decorativeMotion}/>
          <p className="meta">Your device’s reduced motion setting always takes priority.</p>
        </div>
        {error && <p role="alert">{error}</p>}
        <Button type="submit">{busy?"Saving…":"Save profile"}</Button>
      </fieldset>
    </form>
    <WelcomeTour replay/>
  </>;
}
