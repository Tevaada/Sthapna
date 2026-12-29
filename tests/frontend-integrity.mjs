import assert from "node:assert/strict";
import { launch } from "./edge.mjs";
import { serviceBundle } from "./service-bundle.mjs";

const bundle = serviceBundle({
  A: "auth/services/authService", W: "workspaces/services/workspaceService",
  T: "tasks/services/taskService", M: "projects/services/projectMemberService",
  C: "channels/channelService", R: "resources/resourceService",
  S: "tasks/storage/taskStorage", L: "projects/storage/projectStorage",
});
const q = JSON.stringify;
const task = '"1","task-003"';
let pass = 0;
let fail = 0;

async function check(label, body) {
  try {
    await body();
    pass++;
    console.log("PASS", label);
  } catch (error) {
    fail++;
    console.log("FAIL", label, error.message);
  }
}
async function install(tab, role) {
  await tab.go("/login");
  await tab.run("Object.assign(window," + bundle + ");true");
  await tab.run("A.loginUser(" + q({ email: role + "@example.com", password: role[0].toUpperCase() + role.slice(1) + "123" }) +
    ').then(({user})=>{window.me=user;sessionStorage.setItem("sthapna_session",JSON.stringify(user));return true})');
  // Park fixture tabs outside providers. Writes still use the live services and
  // the actual Web Locks and IndexedDB implementation in the same origin.
  await tab.go("/qa-isolated-fixtures");
  await tab.run("Object.assign(window," + bundle + ");window.me=JSON.parse(sessionStorage.getItem('sthapna_session'));true");
}
const outcome = (expression) => "Promise.resolve().then(()=>(" + expression + ")).then(value=>({ok:true,value}),error=>({ok:false,code:error.code,message:error.message}))";
const holdNextLock = `(() => {
  const request = navigator.locks.request.bind(navigator.locks);
  navigator.locks.request = (...args) => {
    navigator.locks.request = request;
    return new Promise((resolve) => { window.releaseQA = () => resolve(request(...args)); });
  };
  return true;
})()`;

async function main() {
  const browser = await launch();
  try {
    const teacher = await browser.tab(), otherTeacher = await browser.tab(), student = await browser.tab(), otherStudent = await browser.tab();
    await Promise.all([install(teacher, "teacher"), install(otherTeacher, "teacher"), install(student, "student"), install(otherStudent, "student")]);
    await check("task storage migration v1, v2 and v3 retains existing records", async () => {
      await teacher.run("S.initializeTaskStorage()");
      const base = await teacher.run("S.getTaskData()");
      for (const version of [1, 2, 3]) {
        const legacy = { version, tasks: base.tasks, taskAssignments: base.taskAssignments };
        if (version >= 2) legacy.taskActivities = [];
        if (version >= 3) legacy.taskSubmissions = [];
        await teacher.run("L.withWorkspaceProjectWriteLock(()=>localStorage.setItem(S.TASK_STORAGE_KEY," + q(JSON.stringify(legacy)) + "))");
        await teacher.run("S.initializeTaskStorage()");
        const result = await teacher.run("JSON.parse(localStorage.getItem(S.TASK_STORAGE_KEY))");
        assert.equal(result.version, 4);
        assert.deepEqual(result.tasks, base.tasks);
        assert.deepEqual(result.taskAssignments, base.taskAssignments);
      }
    });
    let submission;
    await check("real cross-tab submission and review races save unique attempts and one review", async () => {
      const results = await Promise.all([student.run("T.submitTask(me," + task + ',{notes:"Concurrent first"})'),
        otherStudent.run("T.submitTask(me," + task + ',{notes:"Concurrent second"})')]);
      assert.equal(new Set(results.map(({ attempt }) => attempt)).size, 2);
      submission = results[0];
      const review = outcome("T.reviewTaskSubmission(me," + task + "," + q(submission.id) + ',{decision:"Approved"})');
      const reviews = await Promise.all([teacher.run(review), otherTeacher.run(review)]);
      assert.equal(reviews.filter(({ ok }) => ok).length, 1);
      assert.equal(reviews.find(({ ok }) => !ok).code, "conflict");
      assert.equal(await teacher.run("S.getTaskData().taskReviews.filter(x=>x.submissionId===" + q(submission.id) + ").length"), 1);
    });
    await check("concurrent channel and resource writes preserve independent records", async () => {
      const post = (id) => 'C.writeChannelPost(me,"1","general",{action:"create",body:"Parallel post",id:' + q(id) + "})";
      const resource = (id) => 'R.writeResource(me,"1",{action:"create",kind:"link",title:"Parallel resource",category:"brief",url:"https://example.org/",id:' + q(id) + "})";
      await Promise.all([teacher.run(post("one")), otherTeacher.run(post("two")), teacher.run(resource("one")), otherTeacher.run(resource("two"))]);
      assert.equal(await teacher.run('C.listChannels(me,"1","general").then(x=>x.rows.length)'), 2);
      assert.equal(await teacher.run('R.listResources(me,"1").then(x=>x.resources.length)'), 2);
    });
    await check("same-task peers cannot retrieve another author's evidence or feedback", async () => {
      await otherStudent.run('A.registerUser({fullName:"QA Peer",email:"qa-peer@example.invalid",password:"Test622Pass",role:"student"}).then(x=>{window.me=x.user;sessionStorage.setItem("sthapna_session",JSON.stringify(me));return true})');
      await otherStudent.run('W.joinWorkspace("ITE2026",me)');
      const peer = await otherStudent.run("me.id");
      await teacher.run('M.assignProjectMember(me,"1","p1",' + q(peer) + ")");
      await teacher.run("T.assignTaskMember(me," + task + "," + q(peer) + ")");
      assert.equal(await otherStudent.run("T.getTaskSubmissions(me," + task + ").then(x=>x.submissions.length)"), 0);
      const evidence = await student.run("T.submitTask(me," + task + ',{files:[new File(["private bytes"],"evidence.txt",{type:"text/plain"})]})');
      const attempt = await otherStudent.run(outcome("T.getTaskSubmissionAttachment(me," + task + "," + [evidence.id, evidence.attachments[0].id].map(q).join(",") + ")"));
      assert.equal(attempt.ok, false);
      const summary = await teacher.run('T.getWorkspaceSchedule(me,"1").then(rows=>rows.find(x=>x.task.id==="task-003").submissions)');
      assert.ok(summary.some((record) => record.id === evidence.id && record.canReview));
      assert.ok(summary.every((record) => !Object.hasOwn(record, "notes") && !Object.hasOwn(record, "attachments") &&
        !Object.hasOwn(record, "links") && !Object.hasOwn(record.review ?? {}, "feedback")));
      assert.equal(await otherStudent.run('T.getWorkspaceSchedule(me,"1").then(rows=>rows.find(x=>x.task.id==="task-003").submissions.length)'), 0);
    });
    await check("pending submission is denied after task assignment removal", async () => {
      const before = await teacher.run("S.getTaskData().taskSubmissions.length");
      await student.run(holdNextLock);
      await student.run("window.pendingQA=" + outcome("T.submitTask(me," + task + ',{notes:"Pending revocation"})') + ";true");
      await student.wait('typeof releaseQA==="function"', "pending lock not captured");
      await teacher.run("T.removeTaskMember(me," + task + ',"user-001")');
      await student.run("releaseQA();true");
      assert.equal((await student.run("pendingQA")).ok, false);
      assert.equal(await teacher.run("S.getTaskData().taskSubmissions.length"), before);
      await teacher.run("T.assignTaskMember(me," + task + ',"user-001")');
    });
    await check("pending resource download is denied after workspace membership removal", async () => {
      await teacher.run('R.writeResource(me,"2",{id:"permission-file",action:"create",kind:"file",title:"Permission file",category:"brief",file:new File(["restricted"],"resource.txt",{type:"text/plain"})})');
      await otherStudent.run('W.joinWorkspace("DEV2026",me)');
      const membership = await otherStudent.run('W.getUserWorkspaces(me).then(x=>x.find(entry=>entry.workspace.id==="2").membership.id)');
      await otherStudent.run(holdNextLock);
      await otherStudent.run('window.pendingQA=' + outcome('R.openResource(me,"2","permission-file",{download:true})') + ";true");
      await otherStudent.wait('typeof releaseQA==="function"', "pending download lock not captured");
      await teacher.run('W.removeWorkspaceMember("2",' + q(membership) + ',me)');
      await otherStudent.run("releaseQA();true");
      assert.equal((await otherStudent.run("pendingQA")).ok, false);
    });
    await check("rejected task write restores storage and returns no success", async () => {
      const before = await student.run('localStorage.getItem("sthapna_task_data")');
      await student.run('(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="sthapna_task_data"){Storage.prototype.setItem=set;throw new Error("QA rejection")}return set.call(this,k,v)};return true})()');
      const rejected = await student.run(outcome("T.submitTask(me," + task + ',{notes:"Rejected evidence"})'));
      assert.equal(rejected.code, "rejected");
      assert.equal(await student.run('localStorage.getItem("sthapna_task_data")'), before);
    });
    await check("uncertain submission acknowledgement fails closed without permitting a retry", async () => {
      await student.run('(()=>{const put=IDBObjectStore.prototype.put,set=Storage.prototype.setItem;let written=false;IDBObjectStore.prototype.put=function(v,...args){if(this.name==="revisions"&&written&&!v.pending){this.transaction.abort();throw Error("QA commit lost")}return put.call(this,v,...args)};Storage.prototype.setItem=function(k,v){if(k==="sthapna_task_data"){if(written)throw Error("QA rollback lost");written=true}return set.call(this,k,v)};window.restoreQA=()=>{IDBObjectStore.prototype.put=put;Storage.prototype.setItem=set};return true})()');
      const submit = outcome("T.submitTask(me," + task + ',{notes:"Uncertain result"})');
      assert.equal((await student.run(submit)).code, "uncertain");
      await student.run("restoreQA();true");
      const snapshot = await student.run('localStorage.getItem("sthapna_task_data")');
      assert.equal((await student.run(submit)).ok, false);
      assert.equal(await student.run('localStorage.getItem("sthapna_task_data")'), snapshot);
      // Leave the interrupted revision in the disposable profile. No recovery is attempted.
    });
  } finally {
    await browser.close();
  }
}
main().then(() => {
  console.log(JSON.stringify({ pass, fail }));
  process.exitCode = fail ? 1 : 0;
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
