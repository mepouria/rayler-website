<template>
  <div class="view-stack">
    <SectionHeading
      :eyebrow="$t('DISCOUNT CAMPAIGNS')"
      :title="$t('کدهای تخفیف')"
      :description="$t('کدهای تخفیف بسازید، کمپین قیمت محصولات را مدیریت کنید و برای کاربران هدیه بفرستید.')"/>

    <div class="discount-admin-tabs">
      <button :class="{active:activeTab==='codes'}" @click="activeTab='codes'">{{ $t('کدهای تخفیف') }}</button>
      <button :class="{active:activeTab==='products'}" @click="activeTab='products';loadProductDiscounts()">{{ $t('تخفیف مستقیم محصولات') }}</button>
      <button :class="{active:activeTab==='gifts'}" @click="activeTab='gifts'"><Gift :size="13"/> {{ $t('ارسال هدیه') }}</button>
    </div>

    <!-- ══════════════ TAB 1 · discount codes ══════════════ -->
    <template v-if="activeTab === 'codes'">
    <div class="search-toolbar">
      <div class="search-field">
        <Search :size="15"/>
        <input v-model.trim="q" :placeholder="$t('جستجوی کد تخفیف')">
      </div>
      <span class="toolbar-divider"/>
      <button class="btn btn-primary" @click="openEditor"><Plus :size="15"/> {{ $t('ساخت کد تخفیف') }}</button>
      <button class="btn btn-outline" :disabled="loading" @click="loadCodes"><RefreshCw :size="15" :class="{spin: loading}"/> {{ $t('بروزرسانی') }}</button>
    </div>

    <!-- source segmented bar: arena codes are gamification rewards and never mix with normal codes -->
    <div class="source-bar">
      <div class="segmented source-seg">
        <button type="button" :class="{active: sourceTab==='all'}" @click="sourceTab='all'">{{ $t('همه') }}</button>
        <button type="button" :class="{active: sourceTab==='admin'}" @click="sourceTab='admin'">{{ $t('کدهای عادی') }}</button>
        <button type="button" :class="{active: sourceTab==='arena'}" @click="sourceTab='arena'">{{ $t('کدهای آرنا (جایزه)') }}</button>
      </div>
      <span v-if="sourceTab==='arena'" class="chip chip-arena">
        <Gift :size="12"/>
        {{ $t('جایزه‌های خودکار آرنا — با پیشوند RAYLER_ARENA ساخته می‌شوند') }}
      </span>
      <span v-else-if="sourceTab==='admin'" class="source-hint">{{ $t('کدهای دستی که خودتان ساخته‌اید؛ کدهای جایزه آرنا در این فهرست نیستند.') }}</span>
    </div>

    <div v-if="loading" class="table-panel">
      <div class="list-skeleton" :aria-label="$t('در حال دریافت اطلاعات...')">
        <span v-for="i in 6" :key="`csk-${i}`" class="rl-skeleton list-skel-row"></span>
      </div>
    </div>

    <div v-else class="table-panel">
      <table v-if="paged.length" class="data-table">
        <thead>
          <tr>
            <th>{{ $t('کد') }}</th>
            <th>{{ $t('تخفیف') }}</th>
            <th>{{ $t('حداقل مبلغ') }}</th>
            <th>{{ $t('مصرف') }}</th>
            <th>{{ $t('محدودیت‌ها') }}</th>
            <th>{{ $t('انقضا') }}</th>
            <th>{{ $t('فعال') }}</th>
            <th>{{ $t('عملیات') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in paged" :key="d.id">
            <td>
              <span class="chip chip-mono discount-code" :class="{ 'arena-code': isArenaCode(d) }"><Copy :size="12" class="copy-icon" @click="copyCode(d.code)"/>{{ d.code }}</span>
              <small v-if="isArenaCode(d)" class="discount-note discount-note-arena">{{ $t('جایزه آرنا') }}</small>
              <small v-else-if="d.note" class="discount-note">{{ d.note }}</small>
            </td>
            <td><b>{{ discountSummary(d) }}</b></td>
            <td>{{ d.min_amount ? formatMoney(d.min_amount, d.currency) : '—' }}</td>
            <td>{{ faDigits(d.used_count ?? 0) }} / {{ d.max_uses != null ? faDigits(d.max_uses) : '∞' }}</td>
            <td><small>{{ (d.allowed_phones || []).length ? `${faDigits(d.allowed_phones.length)} ${$t('شماره')}` : $t('همه کاربران') }}</small><small class="table-sub">{{ (d.product_codes || []).length ? `${faDigits(d.product_codes.length)} ${$t('محصول')}` : $t('همه محصولات') }}</small></td>
            <td>{{ d.expires_at ? formatDate(d.expires_at) : $t('بدون انقضا') }}</td>
            <td><AppSwitch :model-value="Boolean(d.active)" @update:model-value="toggleActive(d)"/></td>
            <td>
              <div class="cell-actions">
                <button class="btn btn-quiet btn-xs discount-delete" @click="remove(d)"><Trash2 :size="13"/> {{ $t('حذف') }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else class="empty-inline">{{ $t('کد تخفیفی پیدا نشد. اولین کد را بسازید.') }}</div>
      <AppPagination
        :page="page"
        :size="size"
        :total="filtered.length"
        @update:page="page = $event"
        @update:size="size = $event; page = 0"/>
    </div>

    <AppModal :open="editorOpen" :title="$t('ساخت کد تخفیف')" :subtitle="$t('نوع و محدودیت‌های تخفیف را مشخص کنید.')" :width="640" @close="editorOpen = false">
      <div class="form-grid">
        <div class="form-field full">
          <label>{{ $t('نوع تخفیف') }}</label>
          <div class="app-radio-group">
            <AppRadio v-model="form.kind" value="percent" :label="$t('درصدی')" :description="$t('درصدی از مبلغ سفارش کسر می‌شود.')"/>
            <AppRadio v-model="form.kind" value="amount" :label="$t('مبلغ ثابت')" :description="$t('مبلغ مشخصی از سفارش کسر می‌شود.')"/>
          </div>
        </div>
        <div v-if="form.kind === 'percent'" class="form-field">
          <label>{{ $t('درصد تخفیف') }} <span class="required">*</span></label>
          <input v-model.number="form.percentOff" type="number" class="form-control" min="1" max="100">
          <small class="form-hint">{{ $t('مقداری بین ۱ تا ۱۰۰ وارد کنید.') }}</small>
        </div>
        <div v-else class="form-field">
          <label>{{ $t('مبلغ تخفیف') }} <span class="required">*</span></label>
          <input v-model.number="form.amountOff" type="number" class="form-control" min="1">
        </div>
        <div class="form-field">
          <label>{{ $t('واحد پول') }}</label>
          <input class="form-control" value="ریال (IRR)" disabled dir="rtl">
          <small class="form-hint">{{ $t('همه مبالغ سایت به ریال محاسبه می‌شوند.') }}</small>
        </div>
        <div class="form-field">
          <label>{{ $t('حداقل مبلغ سفارش') }}</label>
          <input v-model.number="form.minAmount" type="number" class="form-control" min="0" :placeholder="$t('اختیاری')">
        </div>
        <div class="form-field">
          <label>{{ $t('حداکثر دفعات استفاده') }}</label>
          <input v-model.number="form.maxUses" type="number" class="form-control" min="1" :placeholder="$t('اختیاری')">
        </div>
        <div class="form-field">
          <label>{{ $t('تاریخ انقضا') }}</label>
          <JalaliDatePicker v-model="form.expiresAt" />
          <small class="form-hint">{{ $t('بر اساس تقویم شمسی؛ کد در پایان روز انتخابی منقضی می‌شود.') }}</small>
        </div>
        <div class="form-field">
          <label>{{ $t('پیشوند کد') }}</label>
          <input v-model.trim="form.prefix" class="form-control" :placeholder="$t('مثلاً RAY')" maxlength="10">
        </div>
        <div class="form-field">
          <label>{{ $t('تعداد کد') }}</label>
          <input v-model.number="form.count" type="number" class="form-control" min="1" max="100">
          <small class="form-hint">{{ $t('تعداد کدهایی که یک‌جا ساخته می‌شوند (۱ تا ۱۰۰).') }}</small>
        </div>
        <div class="form-field full">
          <label>{{ $t('شماره‌های مجاز (اختیاری)') }}</label>
          <div class="phone-entry" dir="ltr">
            <input v-model.trim="phoneDraft" class="form-control" inputmode="numeric" autocomplete="off" placeholder="0912xxxxxxx" @keydown.enter.prevent="addPhone">
            <button type="button" class="btn btn-outline" :disabled="!phoneDraft" @click="addPhone"><Plus :size="14"/> {{ $t('افزودن شماره') }}</button>
          </div>
          <div v-if="allowedPhoneList.length" class="selected-phone-list" dir="ltr">
            <span v-for="phone in allowedPhoneList" :key="phone" class="selected-phone">
              {{ phone }}
              <button type="button" :aria-label="$t('حذف شماره')" @click="removePhone(phone)">×</button>
            </span>
          </div>
          <small class="form-hint">{{ $t('هر شماره فقط به همان کاربر اجازه استفاده می‌دهد. در صورت خالی بودن، کد برای همه کاربران قابل استفاده است.') }}</small>
        </div>
        <div class="form-field full">
          <label>{{ $t('محصولات مجاز (اختیاری)') }}</label>
          <div v-if="productsLoading" class="form-hint">{{ $t('در حال دریافت فهرست محصولات...') }}</div>
          <div v-else class="discount-product-selector">
            <div class="discount-product-search"><Search :size="14"/><input v-model.trim="productSearch" :placeholder="$t('جستجوی محصول')"></div>
            <div class="discount-product-picker">
            <label v-for="product in filteredProducts" :key="product.code || product.id" class="discount-product-option">
              <input v-model="form.productCodes" type="checkbox" :value="String(product.code || product.id)" />
              <span>{{ product.displayName || product.display_name || product.code || product.id }}</span>
              <small>{{ product.code || product.id }}</small>
            </label>
            <div v-if="!filteredProducts.length" class="discount-no-products">{{ $t('محصولی با این عبارت پیدا نشد.') }}</div>
            </div>
            <div v-if="form.productCodes.length" class="selected-products-summary">{{ faDigits(form.productCodes.length) }} {{ $t('محصول انتخاب شده') }}</div>
          </div>
          <small class="form-hint">{{ $t('در صورت انتخاب محصول، این کد فقط برای سبدهایی معتبر است که تمام محصولات آن در این فهرست باشند. بدون انتخاب یعنی همه محصولات.') }}</small>
        </div>
        <div class="form-field full">
          <label>{{ $t('یادداشت') }}</label>
          <input v-model.trim="form.note" class="form-control" :placeholder="$t('مثلاً کمپین نوروزی')" maxlength="200">
        </div>
      </div>
      <template #footer>
        <button class="btn btn-quiet" @click="editorOpen = false">{{ $t('انصراف') }}</button>
        <button class="btn btn-primary" :disabled="!formValid || creating" @click="runCreate">
          <InlineLoader v-if="creating" :px="13"/>
          {{ creating ? $t('در حال ساخت...') : $t('ساخت کدها') }}
        </button>
      </template>
    </AppModal>

    <AppModal :open="resultOpen" :title="$t('کدهای ساخته‌شده')" :subtitle="$t('کدها را کپی و بین کاربران توزیع کنید.')" :width="560" @close="resultOpen = false">
      <div class="code-result-list">
        <span v-for="code in generatedCodes" :key="code" class="chip chip-mono">
          {{ code }}
          <button type="button" class="code-copy" :title="$t('کپی کد')" @click="copyCode(code)"><Copy :size="12"/></button>
        </span>
      </div>
      <template #footer>
        <button class="btn btn-primary btn-block" @click="copyAll">{{ $t('کپی همه کدها') }}</button>
      </template>
    </AppModal>
    </template>

    <!-- ══════════════ TAB 2 · direct product discounts (campaigns) ══════════════ -->
    <template v-else-if="activeTab === 'products'">
      <div class="search-toolbar">
        <div class="search-field"><Search :size="15"/><input v-model.trim="saleSearch" :placeholder="$t('جستجوی کمپین تخفیف')"></div>
        <span class="toolbar-divider"/>
        <button class="btn btn-primary" @click="openProductDiscountEditor()"><Plus :size="15"/> {{ $t('کمپین جدید') }}</button>
        <button class="btn btn-outline" :disabled="salesLoading" @click="loadProductDiscounts"><RefreshCw :size="15" :class="{spin: salesLoading}"/> {{ $t('بروزرسانی') }}</button>
      </div>

      <div v-if="salesLoading" class="table-panel">
        <div class="list-skeleton" :aria-label="$t('در حال دریافت کمپین‌ها...')">
          <span v-for="i in 4" :key="`ssk-${i}`" class="rl-skeleton list-skel-row"></span>
        </div>
      </div>

      <div v-else class="table-panel">
        <table v-if="filteredProductDiscounts.length" class="data-table">
          <thead><tr><th>{{ $t('نام کمپین') }}</th><th>{{ $t('میزان تخفیف') }}</th><th>{{ $t('محدوده') }}</th><th>{{ $t('Badge') }}</th><th>{{ $t('مخاطبان') }}</th><th>{{ $t('اعتبار') }}</th><th>{{ $t('فعال') }}</th><th>{{ $t('عملیات') }}</th></tr></thead>
          <tbody><tr v-for="sale in filteredProductDiscounts" :key="sale.id">
            <td><b>{{ sale.name }}</b></td>
            <td><b>{{ sale.percent_off != null ? `٪${faDigits(sale.percent_off)}` : formatMoney(sale.amount_off, 'IRR') }}</b></td>
            <td><span class="chip">{{ sale.scope_type === 'all' ? $t('تمام محصولات') : `${faDigits(toCodeList(sale.product_codes).length)} ${$t('محصول')}` }}</span></td>
            <td><span v-if="sale.badge_note" class="product-sale-preview"><BadgePercent :size="13"/> {{ sale.badge_note }}</span><small v-else>—</small></td>
            <td><small>{{ toIdList(sale.allowed_user_ids).length ? `${faDigits(toIdList(sale.allowed_user_ids).length)} ${$t('مجاز')}` : $t('همه') }}</small><small v-if="toIdList(sale.excluded_user_ids).length" class="table-sub">{{ faDigits(toIdList(sale.excluded_user_ids).length) }} {{ $t('مستثنا') }}</small></td>
            <td><small>{{ sale.starts_at ? formatDate(sale.starts_at) : $t('شروع فوری') }}<br>{{ sale.ends_at ? formatDate(sale.ends_at) : $t('بدون پایان') }}</small></td>
            <td><AppSwitch :model-value="Boolean(sale.active)" @update:model-value="toggleProductDiscount(sale)"/></td>
            <td>
              <div class="cell-actions">
                <button class="btn btn-outline btn-xs" :disabled="resolvingSaleKey != null" @click="openProductDiscountEditor(sale)">
                  <InlineLoader v-if="resolvingSaleKey === String(sale.id)" :px="12"/>
                  <Pencil v-else :size="13"/>
                  {{ $t('ویرایش') }}
                </button>
                <button class="btn btn-quiet btn-xs discount-delete" @click="removeProductDiscount(sale)"><Trash2 :size="13"/> {{ $t('حذف') }}</button>
              </div>
            </td>
          </tr></tbody>
        </table>
        <div v-else class="empty-inline">{{ $t('هنوز کمپین تخفیف محصولی نساخته‌اید.') }}</div>
      </div>

      <AppModal :open="productDiscountEditorOpen" :title="editingSale ? $t('ویرایش کمپین تخفیف') : $t('کمپین تخفیف محصولات')" :subtitle="editingSale ? String(editingSale.name || '') : $t('تخفیف به صورت مستقیم در قیمت تمام پلن‌های محصولات انتخاب‌شده اعمال می‌شود؛ کد تخفیف جدا باقی می‌ماند.')" :width="760" @close="productDiscountEditorOpen=false">
        <div class="form-grid">
          <div class="form-field full"><label>{{ $t('نام کمپین') }}</label><input v-model.trim="saleForm.name" class="form-control" maxlength="120" :placeholder="$t('مثلاً جشنواره زمستانی')"/></div>
          <div class="form-field full"><label>{{ $t('نوع تخفیف') }}</label><div class="app-radio-group"><AppRadio v-model="saleForm.kind" value="percent" :label="$t('درصدی')"/><AppRadio v-model="saleForm.kind" value="amount" :label="$t('مبلغ ثابت (ریال)')"/></div></div>
          <div v-if="saleForm.kind==='percent'" class="form-field"><label>{{ $t('درصد') }}</label><input v-model.number="saleForm.percentOff" type="number" class="form-control" min="1" max="100"/></div>
          <div v-else class="form-field"><label>{{ $t('مبلغ تخفیف (ریال)') }}</label><input v-model.number="saleForm.amountOff" type="number" class="form-control" min="1"/></div>
          <div class="form-field"><label>{{ $t('محدوده اعمال') }}</label><AppSelect v-model="saleForm.scope" :options="scopeOptions" :searchable="false"/></div>
          <div class="form-field sale-active-field"><label>{{ $t('وضعیت کمپین') }}</label><AppSwitch v-model="saleForm.active" :label="saleForm.active ? $t('فعال') : $t('غیرفعال')"/></div>
          <div class="form-field full"><label>{{ $t('یادداشت کوتاه کنار آیکون تخفیف (اختیاری)') }}</label><input v-model.trim="saleForm.badgeNote" class="form-control" maxlength="12" :placeholder="$t('مثلاً BLACK FRIDAY')"/><small class="form-hint">{{ faDigits(saleForm.badgeNote.length) }}/۱۲ · {{ $t('حداکثر ۱۲ نویسه؛ روی کارت محصول نمایش داده می‌شود.') }}</small></div>
          <div v-if="saleForm.scope==='selected'" class="form-field full">
            <label>{{ $t('محصولات') }}</label>
            <div class="discount-product-selector"><div class="discount-product-search"><Search :size="14"/><input v-model.trim="saleProductSearch" :placeholder="$t('جستجوی محصول')"></div><div class="discount-product-picker">
              <label v-for="product in saleProductsFiltered" :key="product.code || product.id" class="discount-product-option"><input v-model="saleForm.productCodes" type="checkbox" :value="String(product.code || product.id)"/><span>{{ product.display_name || product.displayName || product.code }}</span><small>{{ product.code || product.id }}</small></label>
              <div v-if="!saleProductsFiltered.length" class="discount-no-products">{{ $t('محصولی پیدا نشد.') }}</div>
            </div><div class="selected-products-summary">{{ faDigits(saleForm.productCodes.length) }} {{ $t('محصول انتخاب‌شده') }}</div></div>
          </div>
          <div class="form-field full audience-field">
            <label>{{ $t('نمایش برای کاربران مشخص (اختیاری)') }}</label>
            <UserPicker v-model="saleAllowedUsers" :placeholder="$t('جستجوی کاربر برای محدود کردن کمپین')"/>
            <small class="form-hint">{{ $t('خالی بگذارید تا همه کاربران واجد شرایط، تخفیف را ببینند.') }}</small>
          </div>
          <div class="form-field full audience-field">
            <label>{{ $t('عدم نمایش برای کاربران (اختیاری)') }}</label>
            <UserPicker v-model="saleExcludedUsers" :placeholder="$t('جستجوی کاربر برای مستثنا کردن')"/>
            <small class="form-hint">{{ $t('کاربران این فهرست حتی در صورت حضور در فهرست مجاز، تخفیف را دریافت نمی‌کنند.') }}</small>
          </div>
          <div class="form-field"><label>{{ $t('شروع (اختیاری)') }}</label><DualCalendarDateTime v-model="saleForm.startsAt" clearable/></div>
          <div class="form-field"><label>{{ $t('پایان (اختیاری)') }}</label><DualCalendarDateTime v-model="saleForm.endsAt" clearable/></div>
          <div class="form-field full"><div class="sale-badge-live"><BadgePercent :size="18"/><b>{{ saleForm.kind==='percent' ? `${faDigits(saleForm.percentOff)}٪ ${t('تخفیف')}` : t('تخفیف مبلغ ثابت') }}</b><span v-if="saleForm.badgeNote">{{ saleForm.badgeNote }}</span></div></div>
        </div>
        <template #footer>
          <button class="btn btn-quiet" @click="productDiscountEditorOpen=false">{{ $t('انصراف') }}</button>
          <button class="btn btn-primary" :disabled="!saleFormValid || savingProductDiscount" @click="runSaveProductDiscount">
            <InlineLoader v-if="savingProductDiscount" :px="13"/>
            {{ savingProductDiscount ? $t('در حال ذخیره...') : (editingSale ? $t('ذخیره تغییرات') : $t('ایجاد کمپین')) }}
          </button>
        </template>
      </AppModal>
    </template>

    <!-- ══════════════ TAB 3 · bulk gift send ══════════════ -->
    <template v-else>
      <div class="gift-layout">
        <div class="content-panel gift-panel">
          <div class="gift-head">
            <span class="eyebrow">GIFT DROPS</span>
            <h3>{{ $t('ارسال هدیه') }}</h3>
            <p>{{ $t('برای هر کاربر یک کد تخفیف اختصاصی بسازید و همراه پیام شخصی از کانال‌های فعال ارسال کنید.') }}</p>
          </div>

          <div class="gift-section">
            <div class="gift-section-title"><Users :size="14"/> {{ $t('مخاطبان') }}</div>
            <div class="segmented gift-seg">
              <button type="button" :class="{active: gift.mode==='broadcast'}" @click="gift.mode='broadcast'"><Radio :size="13"/> {{ $t('همه کاربران فعال') }}</button>
              <button type="button" :class="{active: gift.mode==='selected'}" @click="gift.mode='selected'"><UserRound :size="13"/> {{ $t('کاربران انتخابی') }}</button>
            </div>
            <div v-if="gift.mode==='selected'" class="gift-picker">
              <UserPicker v-model="giftUsers" :placeholder="$t('جستجو و انتخاب کاربران دریافت‌کننده')"/>
              <small v-if="!giftUsers.length" class="form-hint">{{ $t('برای ارسال هدیه حداقل یک کاربر انتخاب کنید.') }}</small>
            </div>
            <div class="gift-picker">
              <span class="gift-picker-label">{{ $t('محروم‌سازی از این هدیه (اختیاری)') }}</span>
              <UserPicker v-model="giftExcluded" :placeholder="$t('جستجو و انتخاب کاربران مستثنا')"/>
            </div>
          </div>

          <div class="gift-section">
            <div class="gift-section-title"><BadgePercent :size="14"/> {{ $t('تنظیمات کد') }}</div>
            <div class="form-grid">
              <div class="form-field full">
                <label>{{ $t('نوع تخفیف') }}</label>
                <div class="app-radio-group">
                  <AppRadio v-model="gift.kind" value="percent" :label="$t('درصدی')"/>
                  <AppRadio v-model="gift.kind" value="amount" :label="$t('مبلغ ثابت (ریال)')"/>
                </div>
              </div>
              <div v-if="gift.kind==='percent'" class="form-field">
                <label>{{ $t('درصد تخفیف') }} <span class="required">*</span></label>
                <input v-model.number="gift.percentOff" type="number" class="form-control" min="1" max="100">
              </div>
              <div v-else class="form-field">
                <label>{{ $t('مبلغ تخفیف (ریال)') }} <span class="required">*</span></label>
                <input v-model.number="gift.amountOff" type="number" class="form-control" min="1">
              </div>
              <div class="form-field">
                <label>{{ $t('حداقل مبلغ سفارش') }}</label>
                <input v-model.number="gift.minAmount" type="number" class="form-control" min="0">
              </div>
              <div class="form-field">
                <label>{{ $t('پیشوند کد') }}</label>
                <input v-model.trim="gift.prefix" class="form-control" maxlength="10" placeholder="GIFT" dir="ltr">
              </div>
              <div class="form-field full">
                <label>{{ $t('تاریخ انقضا') }} <span class="required">*</span></label>
                <DualCalendarDateTime v-model="gift.expiresAt" clearable/>
                <small class="form-hint">{{ $t('کد در تاریخ انتخاب‌شده منقضی می‌شود.') }}</small>
              </div>
            </div>
          </div>

          <div class="gift-section">
            <div class="gift-section-title"><Package :size="14"/> {{ $t('محصولات تحت پوشش') }}</div>
            <AppCheckbox v-model="gift.allProducts" :label="$t('روی همه محصولات')"/>
            <div v-if="!gift.allProducts" class="discount-product-selector">
              <div class="discount-product-search"><Search :size="14"/><input v-model.trim="giftProductSearch" :placeholder="$t('جستجوی محصول')"></div>
              <div class="discount-product-picker">
                <label v-for="product in giftProductsFiltered" :key="product.code || product.id" class="discount-product-option">
                  <input v-model="gift.productCodes" type="checkbox" :value="String(product.code || product.id)"/>
                  <span>{{ product.displayName || product.display_name || product.code || product.id }}</span>
                  <small>{{ product.code || product.id }}</small>
                </label>
                <div v-if="!giftProductsFiltered.length" class="discount-no-products">{{ $t('محصولی با این عبارت پیدا نشد.') }}</div>
              </div>
              <div v-if="gift.productCodes.length" class="selected-products-summary">{{ faDigits(gift.productCodes.length) }} {{ $t('محصول انتخاب شده') }}</div>
            </div>
            <small class="form-hint">{{ $t('با انتخاب محصولات مشخص، کد فقط برای سبدهای حاوی همان محصولات معتبر خواهد بود.') }}</small>
          </div>

          <div class="gift-section">
            <div class="gift-section-title"><MessageSquare :size="14"/> {{ $t('پیام هدیه') }}</div>
            <div class="form-field">
              <label>{{ $t('عنوان') }} <span class="required">*</span></label>
              <input v-model.trim="gift.title" class="form-control" maxlength="120" :placeholder="$t('مثلاً هدیه ویژه رایلر')">
            </div>
            <div class="form-field">
              <label>{{ $t('متن پیام') }} <span class="required">*</span></label>
              <div class="gift-vars">
                <button v-for="token in giftVars" :key="token" type="button" class="gift-var-chip" :title="$t('درج در محل نشانگر')" @click="insertMessageVar(token)">{{ token }}</button>
              </div>
              <textarea ref="giftMessageRef" v-model="gift.message" class="form-control" rows="4" maxlength="500"></textarea>
              <small class="form-hint gift-counter">{{ faDigits(gift.message.length) }}/۵۰۰</small>
              <small class="form-hint">{{ $t('متغیرها هنگام ارسال با مقادیر واقعی هر کاربر جایگزین می‌شوند.') }}</small>
            </div>
          </div>

          <div class="gift-section">
            <div class="gift-section-title"><Send :size="14"/> {{ $t('کانال‌های ارسال') }}</div>
            <div class="gift-channels">
              <div class="gift-channel">
                <AppSwitch v-model="gift.sendInApp"/>
                <div><b>{{ $t('اعلان درون‌سایت') }}</b><small>{{ $t('از طریق زنگ اعلان‌های سایت') }}</small></div>
              </div>
              <div class="gift-channel">
                <AppSwitch v-model="gift.sendEmail"/>
                <div><b>{{ $t('ایمیل') }}</b><small>{{ $t('ارسال به ایمیل حساب کاربری') }}</small></div>
              </div>
              <div class="gift-channel">
                <AppSwitch v-model="gift.sendSms"/>
                <div><b>{{ $t('پیامک') }}</b><small>{{ $t('ارسال به شماره موبایل حساب') }}</small></div>
              </div>
            </div>
            <small class="form-hint">{{ $t('ارسال فقط برای کاربرانی که آن کانال را فعال کرده‌اند انجام می‌شود.') }}</small>
          </div>

          <button class="btn btn-primary btn-lg gift-send" :disabled="!giftValid || giftSending" @click="runSendGift">
            <Gift :size="16"/>
            <InlineLoader v-if="giftSending" :px="14"/>
            {{ giftSending ? $t('در حال ساخت و ارسال...') : $t('ساخت و ارسال هدیه') }}
          </button>
        </div>

        <div v-if="giftResult" class="content-panel gift-result">
          <div class="gift-result-head">
            <PartyPopper :size="20"/>
            <div class="gift-result-titles">
              <b>{{ $t('{codes} کد برای {users} کاربر ساخته و ارسال شد', { codes: faDigits(giftResult.generated), users: faDigits(giftResult.targets) }) }}</b>
              <small v-if="giftResult.expires_at">{{ $t('تاریخ انقضا') }}: {{ formatDate(giftResult.expires_at) }}</small>
            </div>
            <button class="btn btn-quiet btn-sm" @click="giftResult=null">{{ $t('بستن') }}</button>
          </div>
          <div class="gift-preview-list">
            <div v-for="row in giftPreviewRows" :key="row.code" class="gift-preview-row">
              <b>{{ row.username }}</b>
              <span class="chip chip-mono">{{ row.code }}<button type="button" class="code-copy" :title="$t('کپی کد')" @click="copyCode(row.code)"><Copy :size="12"/></button></span>
            </div>
          </div>
          <small v-if="giftResult.preview.length > giftPreviewRows.length" class="form-hint">
            {{ $t('و {n} کد دیگر...', { n: faDigits(giftResult.preview.length - giftPreviewRows.length) }) }}
          </small>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { BadgePercent, Copy, Gift, MessageSquare, Package, PartyPopper, Pencil, Plus, Radio, RefreshCw, Search, Send, Trash2, UserRound, Users } from 'lucide-vue-next'
import { api, askConfirm, endpoints, formatDate, formatMoney, notify } from '../api/client'
import { t } from '../i18n'
import { copyText } from '../utils/clipboard'
import { useAction } from '../composables/useAction'
import SectionHeading from '../components/SectionHeading.vue'
import AppModal from '../components/ui/AppModal.vue'
import AppPagination from '../components/ui/AppPagination.vue'
import AppRadio from '../components/ui/AppRadio.vue'
import AppSwitch from '../components/ui/AppSwitch.vue'
import AppCheckbox from '../components/ui/AppCheckbox.vue'
import AppSelect from '../components/ui/AppSelect.vue'
import InlineLoader from '../components/ui/InlineLoader.vue'
import JalaliDatePicker from '../components/ui/JalaliDatePicker.vue'
import DualCalendarDateTime from '../components/ui/DualCalendarDateTime.vue'
import UserPicker from '../components/ui/UserPicker.vue'

/** Structural mirror of UserPicker's PickedUser contract (kept local on purpose). */
interface PickedUser {
  id: string
  database_id?: number
  username: string
  display_name?: string | null
  displayName?: string | null
  phone?: string | null
}

const faDigits = (value: number | string): string => String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

const activeTab = ref<'codes' | 'products' | 'gifts'>('codes')
const sourceTab = ref<'all' | 'admin' | 'arena'>('all')
const items = ref<any[]>([])
const productDiscounts = ref<any[]>([])
const salesLoading = ref(false)
const saleSearch = ref('')
const saleProductSearch = ref('')
const productDiscountEditorOpen = ref(false)
const editingSale = ref<any | null>(null)
const resolvingSaleKey = ref<string | null>(null)
const saleForm = ref(emptySaleForm())
const saleAllowedUsers = ref<PickedUser[]>([])
const saleExcludedUsers = ref<PickedUser[]>([])
const products = ref<any[]>([])
const productsLoading = ref(false)
const productSearch = ref('')
const phoneDraft = ref('')
const loading = ref(true)
const q = ref('')
const page = ref(0)
const size = ref(12)

const editorOpen = ref(false)
const creating = ref(false)
const form = ref(emptyForm())
const resultOpen = ref(false)
const generatedCodes = ref<string[]>([])

const scopeOptions = [
  { value: 'all', label: t('تمام محصولات') },
  { value: 'selected', label: t('محصولات انتخابی') }
]

function emptySaleForm() {
  return {
    name: '',
    kind: 'percent',
    percentOff: 10,
    amountOff: 100000,
    scope: 'all',
    badgeNote: '',
    productCodes: [] as string[],
    startsAt: null as string | null,
    endsAt: null as string | null,
    active: true
  }
}

const filteredProductDiscounts = computed(() => {
  const needle = saleSearch.value.toLocaleLowerCase()
  return !needle ? productDiscounts.value : productDiscounts.value.filter((d) => `${d.name} ${d.badge_note || ''}`.toLocaleLowerCase().includes(needle))
})
const saleProductsFiltered = computed(() => {
  const needle = saleProductSearch.value.toLocaleLowerCase()
  return !needle ? products.value : products.value.filter((p:any) => `${p.display_name || p.displayName || ''} ${p.code || ''}`.toLocaleLowerCase().includes(needle))
})

function emptyForm() {
  return {
    kind: 'percent',
    percentOff: 10,
    amountOff: 100000,
    currency: 'IRR',
    minAmount: null as number | null,
    maxUses: null as number | null,
    expiresAt: '',
    prefix: '',
    count: 1,
    note: '',
    allowedPhones: '',
    productCodes: [] as string[]
  }
}

const filtered = computed(() => {
  const needle = q.value.toLowerCase()
  if (!needle) return items.value
  return items.value.filter((d) => String(d.code || '').toLowerCase().includes(needle))
})

/** Arena reward codes always start with the RAYLER_ARENA prefix. */
function isArenaCode(d: any): boolean {
  return String(d?.code || '').toUpperCase().startsWith('RAYLER_ARENA')
}

const paged = computed(() => filtered.value.slice(page.value * size.value, page.value * size.value + size.value))
const allowedPhoneList = computed(() => form.value.allowedPhones.split(/[\r\n,;]+/).map((v: string) => v.trim()).filter(Boolean))
const filteredProducts = computed(() => {
  const needle = productSearch.value.toLocaleLowerCase()
  if (!needle) return products.value
  return products.value.filter((product: any) => `${product.displayName || product.display_name || ''} ${product.code || ''}`.toLocaleLowerCase().includes(needle))
})

function addPhone() {
  const phone = phoneDraft.value.replace(/[\s-]/g, '')
  if (!/^09\d{9}$/.test(phone)) { notify(t('شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد.'), 'error'); return }
  if (!allowedPhoneList.value.includes(phone)) form.value.allowedPhones = [...allowedPhoneList.value, phone].join('\n')
  phoneDraft.value = ''
}

function removePhone(phone: string) {
  form.value.allowedPhones = allowedPhoneList.value.filter((item: string) => item !== phone).join('\n')
}

watch(() => q.value, () => { page.value = 0 })

const formValid = computed(() => {
  const f = form.value
  if (f.kind === 'percent') {
    const p = Number(f.percentOff)
    if (!Number.isFinite(p) || p < 1 || p > 100) return false
  } else {
    const a = Number(f.amountOff)
    if (!Number.isFinite(a) || a <= 0) return false
  }
  const c = Number(f.count)
  if (!Number.isFinite(c) || c < 1 || c > 100) return false
  return true
})

function discountSummary(d: any) {
  if (d.percent_off != null) return `٪${faDigits(d.percent_off)}`
  return formatMoney(d.amount_off, d.currency)
}

/** Campaign product codes / user ids may arrive as newline-joined strings OR arrays. */
function toCodeList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v)).filter(Boolean)
  if (typeof value === 'string') return value.split(/[\r\n,;]+/).map((v) => v.trim()).filter(Boolean)
  return []
}

function toIdList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v)).filter(Boolean)
  if (typeof value === 'string') return value.split(/[\r\n,;]+/).map((v) => v.trim()).filter(Boolean)
  return []
}

async function loadCodes() {
  loading.value = true
  try {
    const data = await api.get<any>(endpoints.adminDiscountsList(sourceTab.value))
    items.value = data?.items || []
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    loading.value = false
  }
}

async function loadProducts() {
  productsLoading.value = true
  try {
    const productData = await api.get<any>(endpoints.adminProducts({ includeArchived: 'false', page: 0, size: 100 }))
    products.value = productData?.items || []
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    productsLoading.value = false
  }
}

async function load() {
  await Promise.all([loadCodes(), loadProducts()])
}

watch(sourceTab, () => { page.value = 0; void loadCodes() })

function openEditor() {
  form.value = emptyForm()
  phoneDraft.value = ''
  productSearch.value = ''
  editorOpen.value = true
}

async function create() {
  const f = form.value
  const payload: Record<string, unknown> = {
    currency: 'IRR',
    count: Number(f.count)
  }
  if (f.kind === 'percent') payload.percent_off = Number(f.percentOff)
  else payload.amount_off = Number(f.amountOff)
  if (f.minAmount != null && Number(f.minAmount) > 0) payload.min_amount = Number(f.minAmount)
  if (f.maxUses != null && Number(f.maxUses) > 0) payload.max_uses = Number(f.maxUses)
  if (f.expiresAt) payload.expires_at = new Date(f.expiresAt).toISOString()
  if (f.prefix) payload.prefix = f.prefix
  if (f.note) payload.note = f.note
  const phones = f.allowedPhones.split(/[\r\n,;]+/).map((v: string) => v.trim()).filter(Boolean)
  if (phones.length) payload.allowed_phones = phones
  if (f.productCodes.length) payload.product_codes = f.productCodes
  creating.value = true
  try {
    const data = await api.post<any>(endpoints.adminDiscounts, payload)
    generatedCodes.value = (data?.items || []).map((x: any) => x.code).filter(Boolean)
    editorOpen.value = false
    if (generatedCodes.value.length) resultOpen.value = true
    notify(t('کدهای تخفیف ساخته شدند.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  } finally {
    creating.value = false
  }
}

const createAction = useAction(create)

function runCreate() {
  void createAction.run().catch((error: any) => notify(error?.message || t('خطا'), 'error'))
}

async function toggleActive(d: any) {
  const next = !d.active
  try {
    await api.patch(endpoints.adminDiscountToggle(d.id), { active: next })
    d.active = next
    notify(t('وضعیت کد تخفیف تغییر کرد.'))
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function remove(d: any) {
  if (!await askConfirm(t('این کد تخفیف برای همیشه حذف شود؟'), t('حذف کد تخفیف'), t('حذف'))) return
  try {
    await api.delete(endpoints.adminDiscountToggle(d.id))
    notify(t('کد تخفیف حذف شد.'))
    await load()
  } catch (e: any) {
    notify(e.message, 'error')
  }
}

async function copyCode(code: string) {
  const ok = await copyText(code)
  if (ok) notify(t('کد کپی شد.'))
  else notify(t('کپی خودکار ممکن نشد؛ کد را دستی انتخاب کنید.'), 'error')
}

function copyAll() {
  void copyCode(generatedCodes.value.join('\n'))
}

// ───────────────────────── campaigns (tab 2) ─────────────────────────

async function loadProductDiscounts() {
  salesLoading.value = true
  try { const data = await api.get<any>(endpoints.adminProductDiscounts); productDiscounts.value = data?.items || [] }
  catch (e:any) { notify(e.message, 'error') }
  finally { salesLoading.value = false }
}

/** Resolve DATABASE ids into full picked users (search-by-id returns the user).
 *  Results are cached; unresolved ids fall back to a removable "#id" chip. */
const resolvedUsers = new Map<string, PickedUser>()

async function resolveOneUser(id: string): Promise<PickedUser> {
  const cached = resolvedUsers.get(id)
  if (cached) return cached
  try {
    const data = await api.get<any>(endpoints.adminUserSearch(id, 1))
    const hit = (data?.items || [])[0]
    if (hit) {
      const picked: PickedUser = {
        id: String(hit.id ?? id),
        database_id: Number(hit.database_id ?? id),
        username: String(hit.username || `#${id}`),
        display_name: hit.display_name ?? hit.displayName ?? null,
        displayName: hit.display_name ?? hit.displayName ?? null,
        phone: hit.phone ?? null
      }
      resolvedUsers.set(id, picked)
      return picked
    }
  } catch { /* fall through to a placeholder chip */ }
  const placeholder: PickedUser = { id, database_id: Number(id), username: `#${id}`, display_name: null, displayName: null, phone: null }
  resolvedUsers.set(id, placeholder)
  return placeholder
}

async function resolveUsers(ids: string[]): Promise<PickedUser[]> {
  const unique = Array.from(new Set(ids.map((id) => String(id).trim()).filter(Boolean)))
  const out: PickedUser[] = []
  const chunkSize = 8
  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize)
    const resolved = await Promise.all(chunk.map((id) => resolveOneUser(id)))
    out.push(...resolved)
  }
  return out
}

function pickedIds(users: PickedUser[]): number[] {
  return users.map((u) => Number(u.database_id ?? u.id)).filter((n) => Number.isFinite(n))
}

async function openProductDiscountEditor(sale?: any) {
  editingSale.value = sale || null
  saleProductSearch.value = ''
  if (!sale) {
    saleAllowedUsers.value = []
    saleExcludedUsers.value = []
    saleForm.value = emptySaleForm()
    productDiscountEditorOpen.value = true
    return
  }
  // Resolve the audience ids BEFORE opening: UserPicker snapshots modelValue on mount.
  resolvingSaleKey.value = String(sale.id ?? '')
  try {
    const [allowed, excluded] = await Promise.all([
      resolveUsers(toIdList(sale.allowed_user_ids)),
      resolveUsers(toIdList(sale.excluded_user_ids))
    ])
    if (editingSale.value !== sale) return
    saleAllowedUsers.value = allowed
    saleExcludedUsers.value = excluded
    saleForm.value = {
      name: String(sale.name || ''),
      kind: sale.percent_off != null ? 'percent' : 'amount',
      percentOff: Number(sale.percent_off ?? 10),
      amountOff: Number(sale.amount_off ?? 100000),
      scope: sale.scope_type === 'selected' ? 'selected' : 'all',
      badgeNote: String(sale.badge_note || ''),
      productCodes: toCodeList(sale.product_codes),
      startsAt: sale.starts_at ? String(sale.starts_at) : null,
      endsAt: sale.ends_at ? String(sale.ends_at) : null,
      active: Boolean(sale.active)
    }
    productDiscountEditorOpen.value = true
  } catch (e: any) {
    notify(e.message || t('خطا در بازکردن کمپین.'), 'error')
  } finally {
    resolvingSaleKey.value = null
  }
}

const saleFormValid = computed(() => {
  const f = saleForm.value
  if (!f.name) return false
  if (f.scope === 'selected' && !f.productCodes.length) return false
  if (f.kind === 'percent') {
    const p = Number(f.percentOff)
    if (!Number.isFinite(p) || p < 1 || p > 100) return false
  } else {
    const a = Number(f.amountOff)
    if (!Number.isFinite(a) || a < 1) return false
  }
  return true
})

async function saveProductDiscount() {
  const f = saleForm.value
  const payload: Record<string, unknown> = {
    name: f.name,
    scope_type: f.scope,
    badge_note: f.badgeNote || null,
    product_codes: f.scope === 'selected' ? [...f.productCodes] : [],
    allowed_user_ids: pickedIds(saleAllowedUsers.value),
    excluded_user_ids: pickedIds(saleExcludedUsers.value),
    active: Boolean(f.active)
  }
  if (f.kind === 'percent') payload.percent_off = Number(f.percentOff)
  else payload.amount_off = Number(f.amountOff)
  if (f.startsAt) payload.starts_at = new Date(f.startsAt).toISOString()
  if (f.endsAt) payload.ends_at = new Date(f.endsAt).toISOString()
  if (editingSale.value) {
    await api.put(endpoints.adminProductDiscount(editingSale.value.id), payload)
    notify(t('کمپین تخفیف بروزرسانی شد.'))
  } else {
    await api.post(endpoints.adminProductDiscounts, payload)
    notify(t('کمپین تخفیف ایجاد شد.'))
  }
  productDiscountEditorOpen.value = false
  await loadProductDiscounts()
}

const saveSaleAction = useAction(saveProductDiscount)
const savingProductDiscount = saveSaleAction.loading

function runSaveProductDiscount() {
  void saveSaleAction.run().catch((error: any) => notify(error?.message || t('خطا'), 'error'))
}

async function toggleProductDiscount(sale:any) {
  const next = !sale.active
  try { await api.patch(endpoints.adminProductDiscount(sale.id), {active:next}); sale.active = next; notify(t('وضعیت کمپین تغییر کرد.')) }
  catch(e:any) { notify(e.message, 'error') }
}

async function removeProductDiscount(sale:any) {
  if (!await askConfirm(t('این کمپین تخفیف حذف شود؟'), t('حذف کمپین'), t('حذف'))) return
  try { await api.delete(endpoints.adminProductDiscount(sale.id)); notify(t('کمپین حذف شد.')); await loadProductDiscounts() }
  catch(e:any) { notify(e.message, 'error') }
}

// ───────────────────────── gift composer (tab 3) ─────────────────────────

const gift = ref({
  mode: 'broadcast' as 'broadcast' | 'selected',
  kind: 'percent',
  percentOff: 15,
  amountOff: 500000,
  minAmount: 0,
  expiresAt: null as string | null,
  prefix: 'GIFT',
  allProducts: true,
  productCodes: [] as string[],
  title: '',
  message: 'سلام ##username! یه کد تخفیف اختصاصی برات داریم: ##code',
  sendInApp: true,
  sendEmail: true,
  sendSms: false
})

const giftUsers = ref<PickedUser[]>([])
const giftExcluded = ref<PickedUser[]>([])
const giftProductSearch = ref('')
const giftMessageRef = ref<HTMLTextAreaElement | null>(null)
const giftVars = ['##username', '##display_name', '##code', '##percent', '##expires'] as const

const giftProductsFiltered = computed(() => {
  const needle = giftProductSearch.value.toLocaleLowerCase()
  if (!needle) return products.value
  return products.value.filter((p: any) => `${p.displayName || p.display_name || ''} ${p.code || ''}`.toLocaleLowerCase().includes(needle))
})

const giftResult = ref<{ generated: number; targets: number; expires_at: string | null; preview: { username: string; code: string }[] } | null>(null)
const giftPreviewRows = computed(() => {
  const rows = giftResult.value?.preview
  return rows ? rows.slice(0, 200) : []
})

const giftValid = computed(() => {
  const g = gift.value
  if (g.mode === 'selected' && !giftUsers.value.length) return false
  if (g.kind === 'percent') {
    const p = Number(g.percentOff)
    if (!Number.isFinite(p) || p < 1 || p > 100) return false
  } else {
    const a = Number(g.amountOff)
    if (!Number.isFinite(a) || a < 1) return false
  }
  if (!g.expiresAt) return false
  if (!g.allProducts && !g.productCodes.length) return false
  if (!g.title.trim() || !g.message.trim()) return false
  return true
})

function insertMessageVar(token: string) {
  const el = giftMessageRef.value
  const text = gift.value.message
  if (!el) {
    gift.value.message = `${text}${token}`
    return
  }
  const start = el.selectionStart ?? text.length
  const end = el.selectionEnd ?? start
  gift.value.message = `${text.slice(0, start)}${token}${text.slice(end)}`
  void nextTick(() => {
    el.focus()
    const caret = start + token.length
    el.setSelectionRange(caret, caret)
  })
}

async function sendGift() {
  const g = gift.value
  if (g.mode === 'selected' && !giftUsers.value.length) { notify(t('حداقل یک کاربر دریافت‌کننده انتخاب کنید.'), 'error'); return }
  if (g.kind === 'percent') {
    const p = Number(g.percentOff)
    if (!Number.isFinite(p) || p < 1 || p > 100) { notify(t('درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.'), 'error'); return }
  } else {
    const a = Number(g.amountOff)
    if (!Number.isFinite(a) || a < 1) { notify(t('مبلغ تخفیف نامعتبر است.'), 'error'); return }
  }
  if (!g.expiresAt) { notify(t('تاریخ انقضای هدیه را مشخص کنید.'), 'error'); return }
  if (!g.allProducts && !g.productCodes.length) { notify(t('حداقل یک محصول انتخاب کنید یا گزینه همه محصولات را فعال کنید.'), 'error'); return }
  if (!g.title.trim()) { notify(t('عنوان پیام هدیه الزامی است.'), 'error'); return }
  if (!g.message.trim()) { notify(t('متن پیام هدیه الزامی است.'), 'error'); return }

  const audience = g.mode === 'broadcast' ? t('همه کاربران فعال') : t('{n} کاربر انتخاب‌شده', { n: faDigits(giftUsers.value.length) })
  const discountText = g.kind === 'percent' ? `${faDigits(g.percentOff)}٪` : formatMoney(g.amountOff)
  const channels: string[] = []
  if (g.sendInApp) channels.push(t('اعلان درون‌سایت'))
  if (g.sendEmail) channels.push(t('ایمیل'))
  if (g.sendSms) channels.push(t('پیامک'))
  const summary = t('کد تخفیف {discount} برای {audience} ساخته و از طریق {channels} ارسال می‌شود.', {
    discount: discountText,
    audience,
    channels: channels.length ? channels.join('، ') : t('هیچ کانالی')
  })
  if (!await askConfirm(summary, t('ارسال هدیه'), t('ارسال هدیه'))) return

  const payload: Record<string, unknown> = {
    min_amount: Number(g.minAmount) || 0,
    expires_at: new Date(g.expiresAt).toISOString(),
    prefix: g.prefix || 'GIFT',
    product_codes: g.allProducts ? [] : [...g.productCodes],
    broadcast: g.mode === 'broadcast',
    user_ids: g.mode === 'broadcast' ? [] : pickedIds(giftUsers.value),
    excluded_user_ids: pickedIds(giftExcluded.value),
    title: g.title,
    message: g.message,
    send_in_app: g.sendInApp,
    send_email: g.sendEmail,
    send_sms: g.sendSms
  }
  if (g.kind === 'percent') payload.percent_off = Number(g.percentOff)
  else payload.amount_off = Number(g.amountOff)

  const data = await api.post<any>(endpoints.adminDiscountsBulkSend, payload)
  const preview: any[] = Array.isArray(data?.preview) ? data.preview : []
  giftResult.value = {
    generated: Number(data?.generated ?? preview.length),
    targets: Number(data?.targets ?? 0),
    expires_at: data?.expires_at ?? null,
    preview: preview
      .map((row: any) => ({ username: String(row?.username || ''), code: String(row?.code || '') }))
      .filter((row: { username: string; code: string }) => row.code)
  }
  notify(t('هدیه‌ها ساخته و ارسال شدند.'))
}

const giftSendAction = useAction(sendGift)
const giftSending = giftSendAction.loading

function runSendGift() {
  void giftSendAction.run().catch((error: any) => notify(error?.message || t('خطا'), 'error'))
}

onMounted(load)
</script>

<style scoped>
/* ───────── table polish: sticky header, zebra rows, LTR code cells ───────── */
.data-table thead th { position: sticky; top: 0; z-index: 2; background: #131a26 }
.data-table tbody tr:nth-child(even) { background: rgba(255, 255, 255, .012) }
.data-table tbody tr:hover { background: rgba(200, 241, 105, .06) }
.data-table td:last-child { text-align: end }
.table-panel { overflow-x: auto }

/* list skeletons */
.list-skeleton { display: grid; gap: 8px }
.list-skel-row { display: block; height: 42px }

.spin { animation: rl-spin 1s linear infinite }
@keyframes rl-spin { to { transform: rotate(360deg) } }

.chip-mono { font-family: ui-monospace, monospace; letter-spacing: .5px; direction: ltr; unicode-bidi: embed }
.discount-code { gap: 8px }
.copy-icon { cursor: pointer; color: #8b98a9 }
.copy-icon:hover { color: #c8f169 }
.discount-note { display: block; margin-top: 3px; color: #7c8899; font-size: 9px }
.discount-delete { color: #f4b3bb }
.code-result-list { display: flex; flex-wrap: wrap; gap: 8px }
.code-result-list .chip { padding: 6px 12px; font-size: 11px }
.code-copy { display: grid; place-items: center; border: 0; background: none; color: #8b98a9; cursor: pointer; padding: 0 }
.code-copy:hover { color: #c8f169 }

/* ───────── tabs ───────── */
.discount-admin-tabs { display: flex; gap: 8px; flex-wrap: wrap; border-bottom: 1px solid var(--line); padding-bottom: 10px }
.discount-admin-tabs button { display: inline-flex; align-items: center; gap: 7px; padding: 9px 13px; border: 1px solid var(--line); border-radius: 9px; background: rgba(255, 255, 255, .02); color: var(--muted); font-size: 10px; font-weight: 800; cursor: pointer }
.discount-admin-tabs button.active { border-color: rgba(200, 241, 105, .28); background: rgba(200, 241, 105, .1); color: #d8f39a }

/* ───────── source segmented bar (codes tab) ───────── */
.source-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap }
.source-seg { align-self: flex-start }
.source-hint { color: #7d8ea1; font-size: 10px; line-height: 1.9 }
.chip-arena { display: inline-flex; align-items: center; gap: 6px; border-color: rgba(175, 139, 250, .4); background: rgba(175, 139, 250, .08); color: #cbb6fd; font-size: 9.5px }
.discount-code.arena-code { border-color: rgba(175, 139, 250, .45); background: rgba(175, 139, 250, .09); color: #cbb6fd }
.discount-note-arena { color: #a48ff0 }

.product-sale-preview, .sale-badge-live { display: inline-flex; align-items: center; gap: 6px; padding: 7px 10px; border: 1px solid rgba(200, 241, 105, .28); border-radius: 9px; background: rgba(200, 241, 105, .08); color: #d8f39a; font-size: 10px; font-weight: 900 }
.sale-badge-live { padding: 12px 14px }
.sale-badge-live span { padding-inline-start: 8px; border-inline-start: 1px solid rgba(200, 241, 105, .25); font-size: 9px; color: #eff6df }
.sale-active-field { display: flex; flex-direction: column; gap: 8px }
.audience-field { min-width: 0 }

/* ───────── product multi picker (codes editor / campaigns / gifts) ───────── */
.discount-product-selector { display: grid; gap: 8px }
.discount-product-search { display: flex; align-items: center; gap: 8px; padding: 0 11px; border: 1px solid var(--line); border-radius: 10px; background: var(--panel-2); color: var(--muted) }
.discount-product-search input { width: 100%; min-width: 0; padding: 10px 0; border: 0; outline: 0; background: transparent; color: var(--text); font: inherit }
.discount-product-picker { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; max-height: 210px; overflow: auto; padding: 8px; border: 1px solid var(--line); border-radius: 12px; background: var(--panel-2) }
.discount-product-option { display: flex; align-items: center; gap: 8px; min-width: 0; padding: 8px; border: 1px solid var(--line); border-radius: 9px; color: var(--text); font-size: 11px }
.discount-product-option span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.discount-product-option small { color: var(--muted); font-size: 9px }
.discount-product-option input { accent-color: var(--accent) }
.discount-no-products { grid-column: 1 / -1; padding: 15px; text-align: center; color: var(--muted); font-size: 11px }
.selected-products-summary { font-size: 10px; color: var(--accent) }
@media (max-width: 560px) { .discount-product-picker { grid-template-columns: 1fr } }

/* ───────── phone chips (codes editor) ───────── */
.phone-entry { display: flex; gap: 8px; align-items: center }
.phone-entry .form-control { flex: 1; min-width: 0 }
.selected-phone-list { display: flex; gap: 7px; flex-wrap: wrap; margin-top: 9px }
.selected-phone { display: inline-flex; align-items: center; gap: 7px; padding: 6px 9px; border: 1px solid rgba(200, 241, 105, .26); border-radius: 999px; background: rgba(200, 241, 105, .07); color: var(--text); font: 11px ui-monospace, monospace }
.selected-phone button { width: 17px; height: 17px; padding: 0; border: 0; border-radius: 50%; background: rgba(255, 255, 255, .08); color: var(--muted); cursor: pointer; line-height: 1 }
.selected-phone button:hover { background: rgba(255, 100, 120, .14); color: #ff8e9d }
@media (max-width: 560px) {
  .phone-entry { align-items: stretch; flex-direction: column }
  .phone-entry .btn { width: 100%; justify-content: center }
}

/* ───────── gift composer (tab 3) ───────── */
.gift-layout { display: grid; gap: 18px }
.gift-panel { display: flex; flex-direction: column; gap: 18px }
.gift-head h3 { margin: 2px 0 0; font-size: 16px; font-weight: 900; color: #f0f6fd }
.gift-head p { margin: 6px 0 0; color: #8fa0b3; font-size: 11px; line-height: 1.9 }
.gift-section { display: grid; gap: 11px; padding: 15px; border: 1px solid var(--line); border-radius: 14px; background: rgba(255, 255, 255, .015) }
.gift-section-title { display: flex; align-items: center; gap: 8px; color: #c6b2f3; font-size: 10.5px; font-weight: 900; letter-spacing: .3px }
.gift-section-title:after { content: ""; flex: 1; height: 1px; background: linear-gradient(to left, var(--line), transparent) }
.gift-seg { align-self: flex-start }
.gift-picker { display: grid; gap: 7px }
.gift-picker-label { color: #aeb8c7; font-size: 10px; font-weight: 800 }
.gift-vars { display: flex; flex-wrap: wrap; gap: 6px }
.gift-var-chip { padding: 4px 10px; border: 1px dashed rgba(142, 214, 231, .35); border-radius: 999px; background: rgba(142, 214, 231, .06); color: #b9e8f3; font: 800 10px ui-monospace, monospace; direction: ltr; cursor: pointer; transition: border-color .15s, background .15s }
.gift-var-chip:hover { border-color: rgba(142, 214, 231, .65); background: rgba(142, 214, 231, .13) }
.gift-counter { display: flex; justify-content: flex-end }
.gift-channels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 9px }
.gift-channel { display: flex; align-items: center; gap: 11px; padding: 13px; border: 1px solid var(--line); border-radius: 13px; background: rgba(255, 255, 255, .02) }
.gift-channel > div { display: grid; gap: 2px; min-width: 0 }
.gift-channel b { font-size: 11px; color: #dfe8f2 }
.gift-channel small { color: var(--muted); font-size: 9px }
.gift-send { align-self: flex-start; justify-content: center; min-width: 220px }
.gift-result { display: grid; gap: 14px }
.gift-result-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap }
.gift-result-head > svg { color: #c8f169; flex: none }
.gift-result-titles { display: grid; gap: 3px; min-width: 0; flex: 1 }
.gift-result-titles b { color: #e9f7c8; font-size: 12.5px }
.gift-result-titles small { color: var(--muted); font-size: 10px }
.gift-preview-list { display: grid; gap: 7px; max-height: 320px; overflow: auto }
.gift-preview-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 11px; background: rgba(255, 255, 255, .02) }
.gift-preview-row > b { font-size: 11px; color: #dfe8f2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.gift-preview-row .chip { direction: ltr; font-family: ui-monospace, monospace; gap: 7px }
@media (max-width: 760px) {
  .gift-channels { grid-template-columns: 1fr }
  .gift-send { align-self: stretch }
}
</style>
