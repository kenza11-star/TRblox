//! TRblox cloud handoff. Separate studio authentication; never uses Roblox credentials.
use egui::{Context, Id};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::sync::mpsc::{self, Receiver};
use std::time::Duration;

const URL: &str = "https://3ditorblox.vercel.app/api/studio";
const MAX_RESPONSE: u64 = 8 * 1024 * 1024;

#[derive(Clone)]
struct Project { id: String, name: String, revision: u64 }
struct Place { name: String, xml: String, revision: u64, warnings: Vec<String> }
enum Reply { Projects(Vec<Project>), Place(Place) }
type Job = Receiver<Result<Reply, String>>;

fn valid_id(s: &str) -> bool {
    s.len() == 36 && s.bytes().enumerate().all(|(i,b)|
        if [8,13,18,23].contains(&i) { b == b'-' } else { b.is_ascii_hexdigit() })
}
fn request(token: &str, action: &str, args: Value) -> Result<Value,String> {
    let agent: ureq::Agent = ureq::Agent::config_builder()
        .max_redirects(0).timeout_global(Some(Duration::from_secs(35))).build().into();
    let body = json!({"action": action, "args": args}).to_string();
    let mut response = agent.post(URL).header("Authorization", &format!("Bearer {token}"))
        .header("Content-Type","application/json").send(body.as_bytes())
        .map_err(|_| "TRblox request failed; check connection and Studio token".to_string())?;
    if response.status().as_u16() != 200 { return Err("TRblox rejected request".into()); }
    let text = response.body_mut().with_config().limit(MAX_RESPONSE).read_to_string()
        .map_err(|_| "Invalid or oversized response".to_string())?;
    let data: Value = serde_json::from_str(&text).map_err(|_| "Invalid cloud JSON".to_string())?;
    if data["ok"] != true { return Err("TRblox operation failed".into()); }
    Ok(data["data"].clone())
}
fn list(token: &str) -> Result<Reply,String> {
    let value = request(token,"list_projects",json!({}))?;
    let rows = value.as_array().ok_or("Invalid projects response")?;
    if rows.len() > 100 { return Err("Too many projects".into()); }
    let mut out = Vec::new();
    for row in rows {
        let id = row["id"].as_str().filter(|s|valid_id(s)).ok_or("Invalid project ID")?;
        let name = row["name"].as_str().ok_or("Invalid project name")?;
        let revision = row["revision"].as_u64().ok_or("Invalid revision")?;
        out.push(Project { id: id.into(), name: name.chars().take(100).collect(), revision });
    }
    Ok(Reply::Projects(out))
}
fn verify_place(v: &Value, project: &Project) -> Result<Place,String> {
    if v["changed"] != true || v["projectId"].as_str()!=Some(project.id.as_str())
        || v["revision"].as_u64()!=Some(project.revision) {
        return Err("Project changed; refresh list and retry".into());
    }
    let xml=v["xml"].as_str().ok_or("Missing place XML")?;
    let name=v["filename"].as_str().filter(|s| s.ends_with(".rbxlx") && s.len()<=140
        && s.bytes().all(|b|b.is_ascii_alphanumeric()||b"._-".contains(&b))
        && !s.contains("..")).ok_or("Invalid file name")?;
    if xml.len() > 4_000_000 || v["bytes"].as_u64()!=Some(xml.len() as u64)
        || v["sha256"].as_str()!=Some(format!("{:x}",Sha256::digest(xml.as_bytes())).as_str()) {
        return Err("Native place checksum or size mismatch".into());
    }
    let warnings=v["compatibility"]["warnings"].as_array().ok_or("Missing compatibility report")?
        .iter().filter_map(|x|x.as_str()).take(12).map(|s|s.chars().take(500).collect()).collect();
    Ok(Place { name:name.into(), xml:xml.into(), revision:project.revision, warnings })
}
fn pull(token:&str, project:Project)->Result<Reply,String>{
    let v=request(token,"native_sync_pull",json!({"projectId":project.id}))?;
    Ok(Reply::Place(verify_place(&v,&project)?))
}
#[derive(Default)]
pub struct CloudPanel {
    open:bool, token:String, projects:Vec<Project>, selected:Option<Project>,
    preview:Option<Place>, job:Option<Job>, status:String
}
impl CloudPanel {
    fn start(&mut self, p:Option<Project>) {
        if self.job.is_some() { return; }
        if !(32..=512).contains(&self.token.len()) || !self.token.bytes().all(|b|(33..=126).contains(&b)) {
            self.status="Enter the TRblox Studio token, not a Roblox password or cookie.".into();return;
        }
        let token=self.token.clone();let (tx,rx)=mpsc::channel();
        self.preview=None;self.job=Some(rx);self.status="Contacting cloud…".into();
        std::thread::spawn(move|| { let result=match p {Some(p)=>pull(&token,p),None=>list(&token)};let _=tx.send(result); });
    }
    pub fn show(&mut self,ctx:&Context,can_open:bool)->Option<(String,Vec<u8>)>{
        if ctx.data_mut(|d|d.remove_temp::<bool>(Id::new("trblox_cloud_open"))).unwrap_or(false){self.open=true;}
        if let Some(job)=&self.job {
            match job.try_recv(){
                Ok(result)=>{self.job=None;match result {
                    Ok(Reply::Projects(p))=>{self.projects=p;self.selected=None;self.status="Select a project.".into();},
                    Ok(Reply::Place(p))=>{self.status="Review compatibility before opening.".into();self.preview=Some(p);},
                    Err(e)=>self.status=e,
                }},
                Err(mpsc::TryRecvError::Disconnected)=>{self.job=None;self.status="Cloud worker stopped.".into();},
                Err(mpsc::TryRecvError::Empty)=>ctx.request_repaint_after(Duration::from_millis(150)),
            }
        }
        if !self.open {return None;}
        let mut open=self.open;let mut result=None;
        egui::Window::new("TRblox Cloud Projects").open(&mut open).collapsible(false).default_width(320.0).show(ctx,|ui|{
            ui.label("Open a copy of a TRblox cloud map in the native engine.");
            ui.add(egui::TextEdit::singleline(&mut self.token).password(true).hint_text("Studio auth token"));
            ui.horizontal(|ui|{
                if ui.add_enabled(self.job.is_none(),egui::Button::new("List projects")).clicked(){self.start(None);}
                if ui.button("Disconnect").clicked(){self.token.clear();self.projects.clear();self.selected=None;self.preview=None;self.job=None;self.status="Disconnected".into();}
            });
            ui.label(&self.status);
            egui::ScrollArea::vertical().max_height(170.0).show(ui,|ui|{
                for p in &self.projects {
                    if ui.selectable_label(self.selected.as_ref().is_some_and(|s|s.id==p.id),format!("{} · r{}",p.name,p.revision)).clicked(){self.selected=Some(p.clone());self.preview=None;}
                }
            });
            if ui.add_enabled(self.job.is_none()&&self.selected.is_some(),egui::Button::new("Fetch selected revision")).clicked(){self.start(self.selected.clone());}
            if let Some(p)=&self.preview {
                ui.separator();ui.label(format!("{} (revision {})",p.name,p.revision));
                egui::ScrollArea::vertical().max_height(130.0).show(ui,|ui|{for w in &p.warnings {ui.label(w);}});
                ui.label("Review scripts before Play. Save the current place first.");
                if !can_open {ui.label("Stop Play and save/close the current place before opening.");}
                if ui.add_enabled(can_open,egui::Button::new("Open cloud copy")).clicked(){if let Some(p)=self.preview.take(){result=Some((p.name,p.xml.into_bytes()));}}
            }
        });
        self.open=open&&result.is_none();
        if !self.open {self.token.clear();self.projects.clear();self.selected=None;self.preview=None;self.job=None;}
        result
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn validates_uuid() {assert!(valid_id("12345678-1234-1234-1234-123456789abc"));assert!(!valid_id("bad"));}
    #[test] fn verified_place() {
        let p=Project{id:"12345678-1234-1234-1234-123456789abc".into(),name:"Test".into(),revision:2};
        let xml="<roblox version=\"4\"/>";
        let mut v=json!({"changed":true,"projectId":p.id,"revision":2,"filename":"test-r2.rbxlx","xml":xml,"bytes":xml.len(),"sha256":format!("{:x}",Sha256::digest(xml.as_bytes())),"compatibility":{"warnings":[]}});
        assert!(verify_place(&v,&p).is_ok());v["revision"]=json!(3);assert!(verify_place(&v,&p).is_err());
    }
}
