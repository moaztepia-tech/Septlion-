import {test,expect} from '@playwright/test';

async function browserSession(page,token){await page.addInitScript(token=>{if(location.pathname==='/command-center'&&!localStorage.getItem('septlion_session'))localStorage.setItem('septlion_session',JSON.stringify({access_token:token,refresh_token:'fixture',session_key:'browser',expires_at:4102444800,user:{id:'fixture'}}))},token)}
// The pages under test are the Arabic ones, so the visitor's device is Arabic.
test.use({locale:'ar'});
test('360px ADMIN draft/publication and BUYER discovery-to-RFQ flow with server authorization',async({page,context})=>{
 await page.setViewportSize({width:360,height:800});await page.goto('/command-center');
 await expect(page.getByRole('heading',{name:'لوحة فريق سبتليون'})).toBeVisible();await expect(page.getByText('أحدث الطلبات')).toHaveCount(0);
 // A session trade-api does not recognize as an operator never opens the command center.
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'BUYER',refresh_token:'fixture',session_key:'browser',expires_at:4102444800,user:{id:'fixture'}})));
 await page.reload();await page.getByRole('button',{name:'لقد سجّلت الدخول'}).click();
 await expect(page.locator('main [role=alert]')).toBeVisible();await expect(page.getByText('أحدث الطلبات')).toHaveCount(0);
 await page.evaluate(()=>localStorage.removeItem('septlion_session'));
 await browserSession(page,'ADMIN');await page.reload();
 await expect(page.getByText('أحدث الطلبات')).toBeVisible();await page.getByText('المنتجات والقطاعات').click();
 await page.getByLabel('اسم المنتج',{exact:true}).fill('زيت زولانا');await page.getByLabel('رمز الرابط').fill('zollana-oil');await page.getByRole('combobox',{name:'القطاع',exact:true}).selectOption('food');await page.getByLabel('الوصف',{exact:true}).fill('زيت عباد الشمس · تُثبت المواصفة في العرض');await page.getByLabel('رمز الصنف').fill('ZO-OIL-1');await page.getByLabel('اسم التعبئة').fill('عبوة 1 لتر');await page.getByLabel('مواصفة التعبئة').fill('1 لتر × 12');
 await page.getByRole('button',{name:'حفظ كمسودة خاصة'}).click();await expect(page.getByText('مسودة · خاص بالفريق')).toBeVisible();
 await page.getByRole('button',{name:'مراجعة النشر'}).click();await expect(page.getByRole('button',{name:'تأكيد النشر'})).toBeDisabled();await page.getByRole('checkbox').check();await page.getByRole('button',{name:'تأكيد النشر'}).click();await expect(page.getByText('منشور · ظاهر للعملاء')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:'test-results/command-center-360.png',fullPage:true});

 // Continue as a guest: the request is sent first, without a code, and email stays optional.
 await page.evaluate(()=>{for(const k of ['septlion_session','septlion_access','septlion_refresh'])localStorage.removeItem(k)});
 await page.goto('/discover');
 await expect(page.getByRole('heading',{name:'زيت زولانا',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/ابدأ طلب هذا المنتج/}).click();await expect(page).toHaveURL(/\/prepare\?product=/);
 await page.getByLabel(/بلد الوجهة/).fill('Dar es Salaam');await page.getByLabel('حاويات عبوة 1 لتر').fill('2');await page.getByRole('combobox',{name:'طريقة الدفع',exact:true}).selectOption('L/C');await page.getByRole('button',{name:/متابعة إلى طلبك/}).click();await expect(page).toHaveURL(/\/require\?source=feed/);
 await page.getByRole('link',{name:'أعدّل التفاصيل',exact:true}).click();await expect(page).toHaveURL(/\/review$/);
 const contact=page.getByRole('region',{name:'بيانات التواصل'});await contact.getByLabel('الاسم',{exact:true}).fill('معاذ إبراهيم');await contact.getByLabel('الشركة',{exact:true}).fill('TEST Septlion');await page.getByRole('button',{name:'إرسال الطلب لإعداد العرض'}).click();await expect(contact.locator('#contact-phone')).toBeFocused();await expect(page).toHaveURL(/\/review$/);await contact.getByRole('combobox',{name:'رمز الدولة'}).selectOption('+20');await contact.locator('#contact-phone').fill('1012345678');await page.getByRole('button',{name:'إرسال الطلب لإعداد العرض'}).click();await expect(page).toHaveURL(/\/request\?id=/);
 const observations=await(await page.request.get('http://127.0.0.1:3299/observations')).json();expect(observations.requests).toHaveLength(1);expect(observations.engine).toBe('postgresql');expect(observations.requests[0].variants[0].containers).toBe(2);expect(observations.requests[0].variants[0].skuId).toBeTruthy();expect(observations.otpChannels).toEqual([]);
 // A signed-in buyer sends a second request and follows it to the offer.
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'PHONE',refresh_token:'fixture',session_key:'buyer',expires_at:4102444800,user:{id:'phone-buyer'}})));
 await page.goto('/require');await page.getByRole('button',{name:'القائمة',exact:true}).click();await page.getByRole('menuitem',{name:'طلب جديد',exact:true}).click();await page.getByRole('textbox',{name:'احتياجك أو إجابتك'}).fill('زيت عباد الشمس');await page.getByRole('button',{name:'إضافة إلى الطلب'}).click();await expect(page.getByRole('log')).toContainText('زيت عباد الشمس');await page.goto('/review');
 await page.getByLabel('المنتج',{exact:true}).fill('زيت عباد الشمس');await page.getByRole('textbox',{name:/^الكمية/}).fill('2 FCL');await page.getByRole('textbox',{name:/^التعبئة/}).fill('1L');await page.getByRole('textbox',{name:/^الوجهة/}).fill('Dar es Salaam');await page.getByRole('combobox',{name:/شرط الشحن/}).selectOption('CIF');await page.getByRole('combobox',{name:/طريقة الدفع/}).selectOption('L/C');
 await contact.getByLabel('الاسم',{exact:true}).fill('معاذ إبراهيم');await contact.getByLabel('الشركة',{exact:true}).fill('TEST Septlion');await contact.getByRole('combobox',{name:'رمز الدولة'}).selectOption('+20');await contact.locator('#contact-phone').fill('1012345678');await contact.locator('#contact-email').fill('buyer@fixture.invalid');await page.getByRole('button',{name:'إرسال الطلب لإعداد العرض'}).click();await expect(page).toHaveURL(/\/request\?id=[a-zA-Z0-9-]+$/);await expect(page.getByRole('heading',{name:'زيت عباد الشمس',exact:true})).toBeVisible();

 const requirementId=new URL(page.url()).searchParams.get('id');const beforeOffer=await(await page.request.get('http://127.0.0.1:3299/observations')).json();const rfq=beforeOffer.rfqs.find(r=>r.requirementId===requirementId);expect(rfq).toBeTruthy();
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'ADMIN',refresh_token:'fixture',session_key:'operator',expires_at:4102444800,user:{id:'actor-admin'}})));
 await page.goto('/operations');await page.getByRole('button',{name:/زيت عباد الشمس/}).first().click();await expect(page.getByRole('heading',{name:'إصدار عرض سعر',exact:true})).toBeVisible();await expect(page.getByLabel('وصف البند')).toHaveValue(/^زيت عباد الشمس/);await page.getByLabel('سعر الوحدة',{exact:true}).fill('1');await page.getByRole('combobox',{name:'الدفع',exact:true}).selectOption('LC');await page.getByLabel('مرجع عرض المورد').fill('TEST-SUPPLIER-QUOTE-01');await page.getByRole('button',{name:'إصدار العرض',exact:true}).click();await expect(page.getByText('تم إصدار العرض وحفظه.',{exact:false})).toBeVisible();
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'PHONE',refresh_token:'fixture',session_key:'buyer',expires_at:4102444800,user:{id:'phone-buyer'}})));
 await page.goto('/offer?requirement='+requirementId);await expect(page.getByRole('button',{name:'قبول النسخة 1 وتثبيت الطلب',exact:true})).toBeDisabled();await page.getByRole('checkbox').check();await page.getByRole('button',{name:'قبول النسخة 1 وتثبيت الطلب',exact:true}).click();await expect(page.getByRole('heading',{name:'تم تثبيت الشروط التجارية'})).toBeVisible();const transactionId=new URL(page.url()).searchParams.get('id');
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'ADMIN',refresh_token:'fixture',session_key:'operator',expires_at:4102444800,user:{id:'actor-admin'}})));
 await page.goto('/operations?transactionId='+transactionId);await page.getByLabel('مرجع التحديث وملاحظاته').fill('TEST — preparation reference recorded');await page.getByRole('button',{name:'بدء التجهيز',exact:true}).click();await expect(page.getByText('تم حفظ تحديث التنفيذ.')).toBeVisible();
 await page.evaluate(()=>localStorage.setItem('septlion_session',JSON.stringify({access_token:'PHONE',refresh_token:'fixture',session_key:'buyer',expires_at:4102444800,user:{id:'phone-buyer'}})));
 await page.goto('/execution?id='+transactionId);await expect(page.locator('.transaction-timeline .is-running')).toContainText('تجهيز الطلب');await page.goto('/receive?id='+transactionId);await expect(page.getByText('لم تصل الصفقة إلى مرحلة مراجعة الاستلام')).toBeVisible();
 await page.goto('/account');await page.getByRole('button',{name:'تسجيل الخروج',exact:true}).click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('septlion_session'))).toBe(null);
 await page.goto('/account?next=/requests');const codeLogin=page.getByRole('region',{name:'الدخول برمز البريد'});await codeLogin.getByLabel('البريد الإلكتروني',{exact:true}).fill('buyer@fixture.invalid');await codeLogin.getByRole('button',{name:'إرسال رمز إلى البريد'}).click();await codeLogin.getByLabel('رمز التحقق',{exact:true}).fill('123456');await codeLogin.getByRole('button',{name:'تأكيد البريد',exact:true}).click();await expect(page).toHaveURL(/\/requests$/);expect((await(await page.request.get('http://127.0.0.1:3299/observations')).json()).otpChannels).toEqual(['email']);

});
