const $ = (id) => document.getElementById(id);
const CONFIG_KEY = "p2p_supabase_config";
const DEFAULT_CONFIG = {
  url: "https://tvhkabykgymzgldpdzfl.supabase.co",
  key: "sb_publishable_nPzXBh-zJJqvhUvGoI7LbQ_Zg413m4Y"
};
let supabase = null;
let currentUser = null;
let products = [];

function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
function show(id){["setup-screen","auth-screen","app-screen"].forEach(x=>$(x).classList.toggle("hidden",x!==id))}
function config(){
 try {
  const saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null");
  return saved?.url && saved?.key ? saved : DEFAULT_CONFIG;
 } catch {
  return DEFAULT_CONFIG;
 }
}
function connect(){const c=config();if(!c?.url||!c?.key||!window.supabase)return false;supabase=window.supabase.createClient(c.url,c.key);return true}
function usernameEmail(username){return username.trim().toLowerCase()+"@pod2pod-control.invalid"}
function formatMoney(value){return new Intl.NumberFormat("fa-IR").format(Number(value)||0)+" تومان"}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showAuthError(message){$("auth-message").textContent=message}

$("open-setup").onclick=()=>show("setup-screen");
$("change-config").onclick=()=>{const c=config();$("supabase-url").value=c?.url||"";$("supabase-key").value=c?.key||"";show("setup-screen")};
$("back-login").onclick=()=>show("auth-screen");
$("setup-form").onsubmit=e=>{e.preventDefault();const url=$("supabase-url").value.trim().replace(/\/$/,"");const key=$("supabase-key").value.trim();if(!url.startsWith("https://")||!key){toast("آدرس یا کلید معتبر نیست");return}localStorage.setItem(CONFIG_KEY,JSON.stringify({url,key}));if(connect()){toast("تنظیمات اتصال ذخیره شد");show("auth-screen")}else toast("کتابخانه اتصال بارگذاری نشد")};

$("login-form").onsubmit=async e=>{
 e.preventDefault();showAuthError("");
 if(!connect()){show("setup-screen");toast("ابتدا اتصال دیتابیس را تنظیم کن");return}
 const username=$("username").value.trim();const password=$("password").value;
 if(!/^[a-zA-Z0-9._-]{3,30}$/.test(username)){showAuthError("نام کاربری باید ۳ تا ۳۰ حرف انگلیسی، عدد یا . _ - باشد.");return}
 try{
  const {data,error}=await supabase.auth.signInWithPassword({email:usernameEmail(username),password});
  if(error)throw error;
  currentUser=data.user;sessionStorage.setItem("p2p_username",username);await loadProducts();enterApp(username);
 }catch(err){showAuthError(err.message.includes("Invalid login")?"نام کاربری یا رمز عبور اشتباه است. اگر اولین ورود است، ابتدا حساب را بساز.":err.message)}
};

async function loadProducts(){
 const {data,error}=await supabase.from("products").select("*").order("created_at",{ascending:false});
 if(error)throw error;products=data||[];render();
}
function enterApp(username){$("user-label").textContent="کاربر: "+username;show("app-screen")}
async function refresh(){try{await loadProducts()}catch(e){toast("خطا در دریافت اطلاعات: "+e.message)}}
$("logout").onclick=async()=>{await supabase?.auth.signOut();currentUser=null;products=[];show("auth-screen")};

function render(){
 $("total-count").textContent=new Intl.NumberFormat("fa-IR").format(products.length);
 $("available-count").textContent=new Intl.NumberFormat("fa-IR").format(products.filter(p=>p.quantity>0).length);
 $("out-count").textContent=new Intl.NumberFormat("fa-IR").format(products.filter(p=>p.quantity<=0).length);
 const q=$("search").value.trim().toLowerCase(),filter=$("stock-filter").value;
 const list=products.filter(p=>{
  const match=[p.code,p.name,p.category].some(v=>String(v||"").toLowerCase().includes(q));
  return match&&(filter==="all"||(filter==="in"?p.quantity>0:p.quantity<=0));
 });
 $("product-list").innerHTML=list.length?list.map(p=>`
 <article class="product-row">
  <div class="product-main"><div class="product-title">${escapeHtml(p.name)}</div><div class="product-meta">کد: ${escapeHtml(p.code)} · ${escapeHtml(p.category||"بدون دسته‌بندی")} · تعداد: ${new Intl.NumberFormat("fa-IR").format(p.quantity)}</div>${p.notes?`<div class="product-meta">${escapeHtml(p.notes)}</div>`:""}</div>
  <div class="product-side"><div class="product-price">${formatMoney(p.price)}</div><span class="status ${p.quantity>0?"in":"out"}">${p.quantity>0?"موجود":"ناموجود"}</span><div class="row-actions"><button class="mini-btn" data-edit="${p.id}">ویرایش</button><button class="mini-btn delete" data-delete="${p.id}">حذف</button></div></div>
 </article>`).join(""):'<div class="empty-state">محصولی پیدا نشد. کد یا عبارت دیگری جستجو کن.</div>';
}
$("search").oninput=render;$("stock-filter").onchange=render;
$("add-product").onclick=()=>openProduct();
$("close-dialog").onclick=$("cancel-dialog").onclick=()=>$("product-dialog").close();
function openProduct(p=null){
 $("product-form").reset();$("product-id").value=p?.id||"";$("dialog-title").textContent=p?"ویرایش محصول":"افزودن محصول";
 $("product-code").value=p?.code||"";$("product-name").value=p?.name||"";$("product-category").value=p?.category||"";$("product-price").value=p?.price??"";$("product-quantity").value=p?.quantity??0;$("product-notes").value=p?.notes||"";
 $("product-dialog").showModal();
}
$("product-list").onclick=async e=>{
 const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");
 if(edit){openProduct(products.find(p=>p.id===edit.dataset.edit));return}
 if(del){const p=products.find(x=>x.id===del.dataset.delete);if(!confirm(`محصول «${p.name}» حذف شود؟`))return;const {error}=await supabase.from("products").delete().eq("id",p.id);if(error){toast(error.message);return}toast("محصول حذف شد");await refresh()}
};
$("product-form").onsubmit=async e=>{
 e.preventDefault();
 const id=$("product-id").value;
 const item={code:$("product-code").value.trim(),name:$("product-name").value.trim(),category:$("product-category").value.trim(),price:Number($("product-price").value),quantity:Number($("product-quantity").value),notes:$("product-notes").value.trim()};
 if(!item.code||!item.name||item.price<0||item.quantity<0){toast("لطفاً اطلاعات محصول را بررسی کن");return}
 let query;
 if(id)query=supabase.from("products").update(item).eq("id",id);
 else query=supabase.from("products").insert(item);
 const {error}=await query;
 if(error){toast(error.code==="23505"?"این کد محصول قبلاً ثبت شده است.":error.message);return}
 $("product-dialog").close();toast(id?"تغییرات ذخیره شد":"محصول اضافه شد");await refresh();
};
$("export-data").onclick=()=>{
 const blob=new Blob([JSON.stringify({exported_at:new Date().toISOString(),products},null,2)],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="pod2pod-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();URL.revokeObjectURL(a.href);toast("فایل پشتیبان ساخته شد");
};
$("import-data").onclick=()=>$("import-file").click();
$("import-file").onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed.products))throw new Error("ساختار فایل پشتیبان معتبر نیست");
  if(!confirm(`تعداد ${parsed.products.length} محصول از فایل وارد شود؟ کدهای تکراری به‌روزرسانی می‌شوند.`))return;
  for(const p of parsed.products){const item={code:String(p.code||"").trim(),name:String(p.name||"").trim(),category:p.category||"",price:Number(p.price)||0,quantity:Number(p.quantity)||0,notes:p.notes||""};if(!item.code||!item.name)continue;
   const {error}=await supabase.from("products").upsert(item,{onConflict:"user_id,code"});if(error)throw error;
  }
  toast("بازیابی اطلاعات انجام شد");await refresh();
 }catch(err){toast("خطا در بازیابی: "+err.message)}finally{e.target.value=""}
};

(async()=>{
 const c=config();
 if(!c){show("auth-screen");return}
 if(!connect()){show("setup-screen");return}
 const {data}=await supabase.auth.getSession();
 if(data.session){currentUser=data.session.user;const username=sessionStorage.getItem("p2p_username")||"admin";try{await loadProducts();enterApp(username)}catch(e){show("auth-screen");showAuthError(e.message)}}
 else show("auth-screen");
})();
