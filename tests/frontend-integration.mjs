import assert from "node:assert/strict";
import fs from "node:fs";
import { launch } from "./edge.mjs";
import { serviceBundle } from "./service-bundle.mjs";

const bundle = serviceBundle({
  A: "auth/services/authService", W: "workspaces/services/workspaceService",
  P: "projects/services/persistentProjectService", M: "projects/services/projectMemberService",
  T: "tasks/services/taskService", D: "dashboard/services/dashboardService",
  dates: "tasks/utils/taskDeadline", progress: "projects/utils/projectProgress",
  C: "channels/channelService", R: "resources/resourceService",
  S: "tasks/storage/taskStorage", L: "projects/storage/projectStorage",
});
const teacher = { name: "QA Teacher", email: "qa-teacher@example.invalid", role: "teacher" };
const student = { name: "QA Student", email: "qa-student@example.invalid", role: "student" };
const password = "Sthapna-QA-622";
const q = JSON.stringify;
const available = (call) => "Promise.resolve().then(()=>(" + call + ")).then(()=>true,()=>false)";
const snapshots = process.env.STHAPNA_SCREENSHOTS;
const total = { pass: 0, fail: 0 };

async function check(name, run) {
  try {
    await run();
    total.pass++;
    console.log("PASS", name);
  } catch (error) {
    total.fail++;
    console.log("FAIL", name, error.message);
  }
}
async function inject(tab) {
  await tab.run("Object.assign(window," + bundle + ");window.me=JSON.parse(sessionStorage.getItem('sthapna_session'));true");
}
async function register(tab, account) {
  await tab.go("/signup");
  await tab.select("input[name=role][value=" + account.role + "]");
  await tab.fill("input[name=fullName]", account.name);
  await tab.fill("input[name=email]", account.email);
  await tab.fill("input[name=password]", password);
  await tab.fill("input[name=confirmPassword]", password);
  await tab.select("form button[type=submit]");
  await tab.wait("location.pathname==='/workspaces'", "registration navigation");
}
async function signIn(tab, email, destination = "/workspaces") {
  await tab.fill("form input[name=email]", email);
  await tab.fill("form input[name=password]", password);
  await tab.select("form button[type=submit]");
  await tab.wait("location.pathname===" + q(destination), "login navigation " + destination);
}
async function submitEvidence(tab, notes, attach) {
  await tab.fill('textarea[placeholder="Describe what you completed..."]', notes);
  if (attach) {
    await tab.fill('textarea[placeholder="https://github.com/..."]', "https://example.org/evidence");
    await tab.run(`(() => {
      const input = document.querySelector("input[type=file]");
      const data = new DataTransfer();
      data.items.add(new File([new Uint8Array([3, 0, 155, 255])], "integration.txt", { type: "text/plain" }));
      input.files = data.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    })()`);
  }
  await tab.run('(()=>{const form=document.querySelector(\'textarea[placeholder="Describe what you completed..."]\').form;form.requestSubmit();form.requestSubmit();return true})()');
  await tab.see("Work submitted successfully.");
}

async function checkFormAccessibility(owner, guest, base) {
  await guest.go("/signup");
  await guest.see("Create an account");
  const { nodes } = await guest.send("Accessibility.getFullAXTree");
  assert.ok(nodes.some((node) => node.role?.value === "textbox" && node.name?.value === "Email address"));
  assert.ok(nodes.some((node) => node.role?.value === "radio" && node.name?.value === "Student"));
  await owner.go(base + "/tasks");
  await owner.width(1440);
  await owner.click("New Task");
  await owner.select('button[aria-label="Choose start date"]');
  await owner.wait("document.activeElement.hasAttribute('data-calendar-day')", "date picker did not focus a day");
  const before = await owner.run("document.activeElement.getAttribute('aria-label')");
  async function press(key, code) {
    const params = { key, code: key, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
    await owner.send("Input.dispatchKeyEvent", { ...params, type: "rawKeyDown" });
    await owner.send("Input.dispatchKeyEvent", { ...params, type: "keyUp" });
  }
  await press("ArrowRight", 39);
  await owner.wait("document.activeElement.hasAttribute('data-calendar-day')&&document.activeElement.getAttribute('aria-label')!==" + q(before), "date picker did not navigate dates");
  await press("Escape", 27);
  await owner.wait('document.activeElement.getAttribute("aria-label")==="Choose start date"&&!!document.querySelector("dialog[open]")', "date picker did not restore focus");
  await owner.select('dialog[open] button[aria-label="Close dialog"]');
}

async function main() {
  const browser = await launch();
  if (snapshots) fs.mkdirSync(snapshots, { recursive: true });
  try {
    if (process.argv.includes("--accessibility-only")) {
      const owner = await browser.tab(), guest = await browser.tab();
      await owner.go("/login");
      await owner.fill("input[name=email]", "teacher@example.com");
      await owner.fill("input[name=password]", "Teacher123");
      await owner.select("form button[type=submit]");
      await owner.wait('location.pathname==="/workspaces"', "demo fixture login");
      await check("accessible labels, date picker keyboard navigation and focus return",
        () => checkFormAccessibility(owner, guest, "/workspaces/1"));
      return;
    }
    const owner = await browser.tab(), learner = await browser.tab(), actor = await browser.tab(), guest = await browser.tab();
    let workspace, project, task, attempt, revision, date, base, memberId, teacherMember;
    await check("teacher and student registration with separate isolated sessions", async () => {
      await register(owner, teacher);
      await register(learner, student);
      await owner.see("Create Workspace");
      await learner.see("No workspaces yet");
      await actor.go("/login"); await signIn(actor, teacher.email);
      await Promise.all([owner, learner, actor].map(inject));
      assert.notEqual(await owner.run("me.id"), await learner.run("me.id"));
      memberId = await learner.run("me.id");
    });
    await check("workspace, invitation join and members", async () => {
      workspace = (await actor.run('W.createWorkspace({name:"Frontend QA Workspace",description:"Isolated integration data"},me)')).workspace;
      base = "/workspaces/" + workspace.id;
      await learner.click("Join Workspace");
      await learner.fill("input[name=inviteCode]", workspace.inviteCode);
      await learner.select("dialog[open] button[type=submit]"); await learner.see(workspace.name);
      await owner.go(base + "/settings?section=members"); await owner.see("Team Members"); await owner.see(student.name); await owner.see(workspace.inviteCode);
    });
    await check("project creation and edit, task, assignment, calendar, notification and dashboard", async () => {
      project = await actor.run("P.createProject(me," + q(workspace.id) + ',{name:"Frontend Integration",description:"Initial brief"})');
      await actor.run("P.updateProject(me," + q(workspace.id) + "," + q(project.id) + ',{name:"Frontend Integration",description:"Updated brief"})');
      await actor.run("M.assignProjectMember(me," + [workspace.id, project.id, memberId].map(q).join(",") + ")");
      date = await actor.run('(()=>{const day=new Date();day.setDate(day.getDate()+1);return dates.getLocalDateKey(day)})()');
      task = await actor.run("T.createTask(me," + q(workspace.id) + "," + q({ title: "Verify the handoff", projectId: project.id, priority: "High", description: "Prepare and review evidence.", dueDate: date }) + ")");
      await actor.run("T.assignTaskMember(me," + [workspace.id, task.id, memberId].map(q).join(",") + ")");
      await learner.go(base + "/projects"); await learner.see("Frontend Integration");
      await learner.go(base + "/assignments"); await learner.see(task.title);
      await learner.go("/notifications?workspace=" + workspace.id); await learner.see("Task assigned"); await learner.see("Upcoming deadline");
      await learner.go("/calendar?workspace=" + workspace.id); await learner.see(task.title);
      await owner.go(base + "/dashboard"); await owner.see("Submissions awaiting your review");
      await owner.go(base + "/dashboard?view=projects"); await owner.see("Frontend Integration");
    });
    await check("edited deadline refreshes calendar and publishes a deadline notice", async () => {
      date = await actor.run('(()=>{const day=new Date();day.setDate(day.getDate()+2);return dates.getLocalDateKey(day)})()');
      await actor.run("T.updateTask(me," + [workspace.id, task.id, { ...task, dueDate: date }].map(q).join(",") + ")");
      await learner.wait('!!document.querySelector(\'button[aria-label*="1 deadlines"]\')', "calendar did not update");
      await learner.go("/notifications?workspace=" + workspace.id); await learner.see("Task deadline changed");
    });
    await check("announcement lands in inbox and resources download only in authorized workspace", async () => {
      await actor.run("C.writeChannelPost(me," + q(workspace.id) + ', "announcements",{id:"qa-ann",action:"create",title:"Integration announcement",body:"Read before submitting.",pinned:true})');
      await learner.see("New announcement");
      await learner.select('main a[href*="post=qa-ann"]'); await learner.see("Integration announcement"); await learner.see("Pinned");
      await actor.run("R.writeResource(me," + q(workspace.id) + ',{id:"qa-file",action:"create",kind:"file",title:"QA guide",category:"brief",file:new File(["resource bytes"],"guide.txt",{type:"text/plain"})})');
      await actor.run("R.writeResource(me," + q(workspace.id) + ',{id:"qa-link",action:"create",kind:"link",title:"Link guide",category:"reference",url:"https://example.org/guide"})');
      await learner.go(base + "/resources"); await learner.see("QA guide"); await learner.see("Link guide");
      await inject(learner);
      assert.equal(await learner.run("R.openResource(me," + q(workspace.id) + ',"qa-file",{download:true}).then(x=>x.blob.text())'), "resource bytes");
      assert.equal(await learner.run(available('R.openResource(me,"2","qa-file",{download:true})')), false);
      assert.equal(await learner.run(available("R.writeResource(me," + q(workspace.id) + ',{id:"denied",action:"create",kind:"link",title:"Denied",category:"brief",url:"https://example.org/"})')), false);
    });
    await check("student submission notes, links, exact bytes, and one attempt on duplicate click", async () => {
      await learner.go(base + "/assignments/" + task.id); await learner.click("Submit work");
      await submitEvidence(learner, "First integrated submission", true);
      await inject(learner);
      const submissions = await learner.run("T.getTaskSubmissions(me," + [workspace.id, task.id].map(q).join(",") + ").then(x=>x.submissions)");
      assert.equal(submissions.length, 1); attempt = submissions[0];
      assert.equal(attempt.links[0], "https://example.org/evidence");
      assert.deepEqual(await actor.run("T.getTaskSubmissionAttachment(me," + [workspace.id, task.id, attempt.id, attempt.attachments[0].id].map(q).join(",") + ").then(async x=>Array.from(new Uint8Array(await x.blob.arrayBuffer())))"), [3, 0, 155, 255]);
    });
    await check("submission notification, teacher review queue and mandatory revision feedback", async () => {
      await owner.go("/notifications?workspace=" + workspace.id); await owner.see("Work submitted");
      await owner.go(base + "/review"); await owner.see(task.title);
      await owner.select('main a[href*="' + attempt.id + '"]'); await owner.see("First integrated submission"); await owner.see("integration.txt");
      await owner.click("Review Submission"); await owner.select('input[value="Revision Required"]');
      await owner.click("Request Revision"); await owner.see("Feedback is required");
      await owner.fill("textarea", "Explain the handoff owner and deadline."); await owner.click("Request Revision");
      await learner.see("Explain the handoff owner and deadline.");
      await learner.go("/notifications?workspace=" + workspace.id); await learner.see("Revision requested");
    });
    await check("revised attempt approval, activity and progress independence", async () => {
      await learner.go(base + "/assignments/" + task.id); await learner.click("Submit revised work");
      await submitEvidence(learner, "Revised integrated evidence", false);
      revision = await actor.run("T.getTaskSubmissions(me," + [workspace.id, task.id].map(q).join(",") + ").then(x=>x.submissions[0])");
      await owner.go(base + "/review/" + task.id + "/" + revision.id); await owner.click("Review Submission");
      await owner.select('input[value="Approved"]'); await owner.click("Approve Submission"); await learner.see("Approved");
      const taskCall = "T.getTask(me," + [workspace.id, task.id].map(q).join(",") + ")";
      assert.equal(await actor.run(taskCall + ".then(x=>x.status)"), "Pending");
      const progressCall = "T.getWorkspaceTasks(me," + q(workspace.id) + ").then(x=>progress.calculateProjectProgress(" + q(project.id) + ",x.tasks).progress)";
      assert.equal(await actor.run(progressCall), 0);
      await actor.run("T.updateTaskStatus(me," + [workspace.id, task.id, "Completed"].map(q).join(",") + ")");
      assert.equal(await actor.run(progressCall), 100);
      const activity = await actor.run("T.getTaskActivities(me," + [workspace.id, task.id].map(q).join(",") + ")");
      assert.equal(activity.filter((event) => event.type === "task.submission_reviewed").length, 2);
      assert.ok(!JSON.stringify(activity).includes("Explain the handoff owner"));
    });
    await check("discussion sends and replies synchronize across tabs", async () => {
      await learner.go(base + "/channels?channel=general"); await owner.go(base + "/channels?channel=general");
      await learner.fill('textarea[aria-label="Message"]', "Student confirms the handoff"); await learner.click("Send");
      await owner.see("Student confirms the handoff"); await owner.click("Reply");
      await owner.fill('textarea[aria-label="Message"]', "Teacher acknowledges receipt"); await owner.click("Send");
      await learner.see("Teacher acknowledges receipt"); assert.equal(await learner.run('document.querySelectorAll("blockquote").length'), 1);
    });
    await check("teacher member scope, direct review denial and private evidence", async () => {
      await register(guest, { name: "QA Teacher Member", email: "qa-member@example.invalid", role: "teacher" });
      await inject(guest);
      teacherMember = await guest.run("me.id");
      await guest.run("W.joinWorkspace(" + q(workspace.inviteCode) + ",me)");
      await guest.go(base + "/review"); await guest.see("Reviews are available to the workspace owner.");
      await inject(guest);
      assert.equal(await guest.run(available("T.getTaskSubmissions(me," + [workspace.id, task.id].map(q).join(",") + ")")), false);
      assert.equal(await guest.run(available("T.createTask(me," + q(workspace.id) + "," + q({ title: "Denied task", projectId: project.id }) + ")")), false);
      await guest.go(base + "/settings"); await guest.see("Workspace Information");
      assert.equal(await guest.run("document.body.innerText.includes('Edit Workspace')"), false);
    });
    const widths = [320, 390, 768, 1024, 1440, 1920];
    const routes = [
      [owner, "/workspaces", "My Workspaces", "workspaces"],
      [owner, base + "/dashboard?view=projects", "Frontend Integration", "dashboard"],
      [owner, base + "/projects", "Frontend Integration", "projects"],
      [owner, base + "/tasks", task?.title, "tasks"],
      [owner, base + "/tasks?task=" + task?.id, "Task Details", "task-details"],
      [owner, base + "/review?category=approved", task?.title, "review"],
      [owner, base + "/review/" + task?.id + "/" + revision?.id, "Revised integrated evidence", "review-detail"],
      [learner, base + "/assignments?category=completed", task?.title, "assignments"],
      [learner, base + "/assignments/" + task?.id, task?.title, "assignment-detail"],
      [owner, base + "/channels?channel=general", "Teacher acknowledges receipt", "discussion"],
      [learner, base + "/channels?channel=announcements", "Integration announcement", "announcements"],
      [learner, base + "/resources", "QA guide", "resources"],
      [learner, base + "/resources?resource=qa-file", "guide.txt", "resource-detail"],
      [learner, "/calendar", "Upcoming deadlines", "calendar"],
      [learner, "/notifications", "New announcement", "notifications"],
      [learner, base + "/notifications", "New announcement", "workspace-notifications"],
      [owner, base + "/settings", "Workspace Information", "workspace-settings"],
      [owner, base + "/settings?section=members", "Team Members", "workspace-members"],
      [learner, "/account", student.email, "account"],
    ];
    await guest.go("/account"); await guest.click("Sign out", 'document.querySelector("main")');
    await guest.wait('location.pathname==="/login"', "guest test browser did not sign out");
    routes.push([guest, "/", "Sthapna", "entry"], [guest, "/login", "Welcome back", "login"],
      [guest, "/signup", "Create an account", "registration"]);
    for (const [tab, url, text, name] of routes) {
      await check("responsive " + name + " at all six widths", async () => {
        await tab.go(url);
        await tab.see(text);
        for (const width of widths) {
          await tab.width(width);
          const measurements = await tab.run('({body:document.documentElement.scrollWidth, main:document.querySelector("main")?.scrollWidth, client:document.querySelector("main")?.clientWidth})');
          assert.ok(measurements.body <= width && (!measurements.main || measurements.main <= measurements.client),
            JSON.stringify({ width, ...measurements }));
          if (snapshots && [390, 1440].includes(width)) {
            await tab.see(text);
            const frame = await tab.send("Page.captureScreenshot", { format: "png" });
            fs.writeFileSync(snapshots + "/" + name + "-" + width + ".png", Buffer.from(frame.data, "base64"));
          }
        }
      });
    }
    await check("contextual drawer stays open on tablet and returns focus on Escape", async () => {
      const trigger = 'button[aria-label="Open navigation menu"]';
      await owner.width(768);
      await owner.go(base + "/dashboard?view=projects");
      await owner.see("Frontend Integration");
      await owner.run("document.querySelector(" + q(trigger) + ").focus()");
      await owner.select(trigger);
      await owner.wait('!!document.querySelector("dialog[open]")', "tablet navigation did not open");
      await owner.select('dialog[open] a[href*="view=activity"]');
      await owner.wait('new URLSearchParams(location.search).get("view")==="activity"', "focused route did not change");
      await owner.wait('!document.querySelector("dialog[open]")', "drawer did not close after selection");
      await owner.width(390);
      await owner.run("document.querySelector(" + q(trigger) + ").focus()");
      await owner.select(trigger);
      await owner.wait('!!document.querySelector("dialog[open]")', "phone navigation did not open");
      if (snapshots) await owner.screenshot(snapshots + "/contextual-drawer-390.png");
      const escape = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 };
      await owner.send("Input.dispatchKeyEvent", { ...escape, type: "keyDown" });
      await owner.send("Input.dispatchKeyEvent", { ...escape, type: "keyUp" });
      await owner.wait('!document.querySelector("dialog[open]")', "Escape did not close drawer");
      assert.equal(await owner.run("document.activeElement.matches(" + q(trigger) + ")"), true);
    });
    await check("accessible labels, date picker keyboard navigation and focus return",
      () => checkFormAccessibility(owner, guest, base));
    await check("dashboard and inbox load with 49 tasks", async () => {
      await actor.run("L.withWorkspaceProjectWriteLock(()=>{const value=S.getTaskData();const base=value.tasks.find(x=>x.id===" + q(task.id) + ");S.saveTaskData({...value,tasks:[...value.tasks,...Array.from({length:48},(_,i)=>({...base,id:crypto.randomUUID(),title:'QA load task '+i}))]})})");
      const start = Date.now();
      await owner.go(base + "/dashboard"); await owner.see("No submissions awaiting review.");
      const dashboard = Date.now() - start;
      const inboxStart = Date.now(); await learner.go("/notifications"); await learner.see("Submission approved");
      console.log("PERF 49 tasks dashboard=" + dashboard + "ms inbox=" + (Date.now() - inboxStart) + "ms");
    });
    const secondStudent = { name: "QA Second Student", email: "qa-student-two@example.invalid", role: "student" };
    let secondId, emptyProject, assignedTask, secondTab;
    const dialog = 'document.querySelector("dialog[open]")';
    const taskSubmit = "dialog[open] button[type=submit]";
    const assignmentInput = "dialog[open] fieldset input[type=checkbox]";
    async function openTaskForm() {
      await owner.go(base + "/tasks");
      await owner.click("New Task");
      await owner.wait('!!document.querySelector("dialog[open] #task-projectId")', "task form did not open");
    }
    async function selectMember(name) {
      await owner.fill('dialog[open] input[type=search]', name);
      await owner.wait("document.querySelectorAll(" + q(assignmentInput) + ").length===1", "member search did not narrow the selector");
      await owner.select(assignmentInput);
    }
    await check("create with two project assignees, assignment activity, notification and student visibility", async () => {
      secondTab = await browser.tab();
      await register(secondTab, secondStudent);
      await inject(secondTab);
      secondId = await secondTab.run("me.id");
      await secondTab.see("Join Workspace");
      await secondTab.click("Join Workspace");
      await secondTab.fill("input[name=inviteCode]", workspace.inviteCode);
      await secondTab.select(taskSubmit);
      await secondTab.see(workspace.name);
      await actor.run("M.assignProjectMember(me," + [workspace.id, project.id, secondId].map(q).join(",") + ")");
      emptyProject = await actor.run("P.createProject(me," + q(workspace.id) + ',{name:"Empty assignment project"})');
      await owner.width(1440);
      await openTaskForm();
      await owner.fill("#task-projectId", project.id);
      await owner.fill("#task-title", "QA assigned together");
      await owner.click("Select project members", dialog);
      await selectMember(student.name);
      await selectMember(secondStudent.name);
      await owner.fill('dialog[open] input[type=search]', "");
      if (snapshots) await owner.screenshot(snapshots + "/task-assignees-1440.png");
      await owner.width(390);
      assert.equal(await owner.run(dialog + ".scrollWidth<=" + dialog + ".clientWidth"), true);
      if (snapshots) await owner.screenshot(snapshots + "/task-assignees-390.png");
      await owner.run("(()=>{const form=" + dialog + ".querySelector('form');form.requestSubmit();form.requestSubmit();return true;})()");
      await owner.see("Task created");
      const data = await actor.run("S.getTaskData()");
      const matching = data.tasks.filter(({ title }) => title === "QA assigned together");
      assert.equal(matching.length, 1);
      [assignedTask] = matching;
      assert.deepEqual(data.taskAssignments.filter(({ taskId }) => taskId === assignedTask.id).map(({ userId }) => userId).sort(), [memberId, secondId].sort());
      const activity = data.taskActivities.filter(({ taskId }) => taskId === assignedTask.id);
      assert.deepEqual(activity.map(({ type }) => type).sort(), ["task.assignee_added", "task.assignee_added", "task.created"]);
      assert.equal(new Set(activity.map(({ actorId }) => actorId)).size, 1);
      const assignedGroup = '[aria-label^="Assigned to "][aria-label*="QA Second Student"]';
      await owner.wait("!!document.querySelector(" + q(assignedGroup) + ")", "card did not show the assigned members");
      await owner.select('button[aria-label="List view"]');
      await owner.wait("!!document.querySelector(" + q(assignedGroup) + ")", "mobile list did not show the assigned members");
      await owner.width(1440);
      await owner.wait("!!document.querySelector(" + q("table " + assignedGroup) + ")", "desktop list did not show the assigned members");
      await learner.go(base + "/tasks"); await learner.see(assignedTask.title);
      await secondTab.go(base + "/assignments"); await secondTab.see(assignedTask.title);
      await secondTab.go("/notifications"); await secondTab.see("Task assigned"); await secondTab.see(assignedTask.title);
    });
    await check("project change clears selection, and a project without eligible members allows unassigned creation", async () => {
      await openTaskForm();
      await owner.fill("#task-projectId", project.id);
      await owner.click("Select project members", dialog);
      await selectMember(student.name);
      await owner.fill("#task-projectId", emptyProject.id);
      await owner.click("Select project members", dialog);
      await owner.see("No eligible project members.");
      await owner.fill("#task-title", "QA unassigned task");
      await owner.select(taskSubmit);
      await owner.see("Task created");
      const data = await actor.run("S.getTaskData()");
      const unassigned = data.tasks.find(({ title }) => title === "QA unassigned task");
      assert.ok(unassigned && unassigned.projectId === emptyProject.id);
      assert.equal(data.taskAssignments.some(({ taskId }) => taskId === unassigned.id), false);
    });
    await check("edit assignees, preserve retained assignments, and revoke task visibility", async () => {
      await owner.go(base + "/tasks?task=" + assignedTask.id);
      await owner.see("Assigned members (2)");
      await owner.click("Edit Task", dialog);
      await owner.click("2 selected", dialog);
      if (snapshots) await owner.screenshot(snapshots + "/task-assignees-edit-1440.png");
      await selectMember(secondStudent.name);
      await owner.select(taskSubmit);
      await owner.see("Task updated");
      const current = await actor.run("S.getTaskData()");
      assert.deepEqual(current.taskAssignments.filter(({ taskId }) => taskId === assignedTask.id).map(({ userId }) => userId), [memberId]);
      assert.equal(current.taskActivities.filter(({ taskId, type }) => taskId === assignedTask.id && type === "task.assignee_removed").length, 1);
      assert.equal(await secondTab.run(available("T.getTask(me," + [workspace.id, assignedTask.id].map(q).join(",") + ")")), false);
    });
    await check("reject unauthorized, cross-workspace and revoked project assignments without partial writes", async () => {
      const payload = { title: "QA forbidden assignment", projectId: project.id };
      const selection = { assigneeIds: [secondId] };
      const createCall = "T.createTask(me," + [workspace.id, payload, selection].map(q).join(",") + ")";
      assert.equal(await learner.run(available(createCall)), false);
      const foreign = (await actor.run('W.createWorkspace({name:"Assignment boundary checkpoint"},me)')).workspace;
      assert.equal(await actor.run(available("T.createTask(me," + [foreign.id, payload, selection].map(q).join(",") + ")")), false);
      const revoke = "M.removeProjectMember(me," + [workspace.id, project.id, secondId].map(q).join(",") + ")";
      const results = await actor.run("Promise.allSettled([" + revoke + "," + createCall + "]).then(x=>x.map(result=>result.status))");
      assert.deepEqual(results, ["fulfilled", "rejected"]);
      assert.equal(await actor.run("S.getTaskData().tasks.some(t=>t.title===" + q(payload.title) + ")"), false);
    });
    await check("rejected assignment storage write keeps the draft and one deliberate retry saves once", async () => {
      await openTaskForm();
      await owner.fill("#task-projectId", project.id);
      await owner.fill("#task-title", "QA assignment storage retry");
      await owner.click("Select project members", dialog);
      await selectMember(student.name);
      await owner.run(`(()=>{
        const write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(key==="sthapna_task_data"){
            Storage.prototype.setItem=write;
            throw new DOMException("QA rejected task write","QuotaExceededError");
          }
          return write.call(this,key,value);
        };
        return true;
      })()`);
      await owner.select(taskSubmit);
      await owner.see("Unable to save task data. Please try again.");
      assert.equal(await owner.run(dialog + '.querySelector("#task-title").value'), "QA assignment storage retry");
      assert.equal(await owner.run(dialog + '.querySelector("fieldset input:checked")!==null'), true);
      assert.equal(await actor.run('S.getTaskData().tasks.some(t=>t.title==="QA assignment storage retry")'), false);
      await owner.select(taskSubmit);
      await owner.see("Task created");
      const data = await actor.run("S.getTaskData()");
      const matching = data.tasks.filter(({ title }) => title === "QA assignment storage retry");
      assert.equal(matching.length, 1);
      assert.equal(data.taskAssignments.filter(({ taskId }) => taskId === matching[0].id).length, 1);
    });
    await check("workspace member removal and cleanup isolate remaining workspaces", async () => {
      const member = await actor.run("W.getWorkspaceMembers(" + q(workspace.id) + ",me).then(x=>x.find(y=>y.userId===" + q(teacherMember) + "))");
      await actor.run("W.removeWorkspaceMember(" + [workspace.id, member.id].map(q).join(",") + ",me)");
      await actor.run("T.deleteTask(me," + [workspace.id, task.id].map(q).join(",") + ")");
      const data = await actor.run("S.getTaskData()");
      assert.ok(!data.taskSubmissions.some((entry) => entry.taskId === task.id) && !data.taskReviews.some((entry) => entry.taskId === task.id));
      await actor.run("P.deleteProject(me," + [workspace.id, project.id].map(q).join(",") + ")");
      await actor.run("W.deleteWorkspace(" + q(workspace.id) + ",me)");
      await learner.go(base + "/resources"); await learner.see("Workspace Unavailable");
      assert.equal(await actor.run(available("C.listChannels(me," + q(workspace.id) + ',"general")')), false);
      assert.equal(await actor.run(available("R.listResources(me," + q(workspace.id) + ")")), false);
      await actor.run("C.listAnnouncementNotifications(me)");
      const survivor = await actor.run('W.createWorkspace({name:"QA cleanup checkpoint",description:"Unrelated workspace"},me)');
      await actor.run("R.listResources(me," + q(survivor.workspace.id) + ")");
      const deletedKeys = await actor.run(`Promise.all([
        ["sthapna-workspace-channels","workspaces",${q(workspace.id)}],
        ["sthapna-workspace-resources","resources",${q([workspace.id, "qa-file"])}],
        ["sthapna-workspace-resources","files",${q([workspace.id, "qa-file"])}]
      ].map(([name,store,key])=>new Promise((resolve,reject)=>{
        const open=indexedDB.open(name,1);
        open.onerror=()=>reject(open.error);
        open.onsuccess=()=>{
          const db=open.result,request=db.transaction(store).objectStore(store).get(key);
          request.onsuccess=()=>{db.close();resolve(request.result===undefined)};
          request.onerror=()=>{db.close();reject(request.error)};
        };
      })))`);
      assert.deepEqual(deletedKeys, [true, true, true]);
      assert.ok((await actor.run("S.getTaskData()")).tasks.some((entry) => entry.workspaceId === "1"));
    });
    await check("protected return links and previous account data cleared", async () => {
      await learner.go("/account"); await learner.see(student.email);
      await learner.click("Sign out", 'document.querySelector("main")');
      await learner.wait('location.pathname==="/login"', "sign out");
      await learner.go("/account"); await learner.see("Welcome back");
      assert.equal(await learner.run("new URLSearchParams(location.search).get('next')"), "/account");
      await signIn(learner, teacher.email, "/account"); await learner.see(teacher.email);
      assert.equal(await learner.run("document.body.innerText.includes(" + q(student.email) + ")"), false);
    });
    await check("no JavaScript console exceptions or hydration errors during core flow", async () => {
      assert.deepEqual([...owner.errors, ...learner.errors, ...guest.errors], []);
    });
  } finally {
    await browser.close();
  }
}

main().then(() => {
  console.log(JSON.stringify(total));
  process.exitCode = total.fail ? 1 : 0;
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
