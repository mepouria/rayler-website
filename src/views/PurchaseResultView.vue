<template>
  <section class="container section-block purchase-result">
    <div class="result-card" :class="{ success: result === 'success' }">
      <div class="result-icon">
        <CheckCircle2 v-if="result === 'success'" /><XCircle v-else />
      </div>
      <span class="eyebrow">{{ $t("PAYMENT RESULT") }}</span>
      <h1>
        {{
          $t(
            result === "success"
              ? "پرداخت با موفقیت انجام شد"
              : "پرداخت تکمیل نشد",
          )
        }}
      </h1>
      <p>
        {{
          $t(
            result === "success"
              ? "سفارش شما ثبت شده است. وضعیت لایسنس و کلیدهای تحویل را می‌توانید در سفارش‌ها مشاهده کنید."
              : "پرداخت تأیید نشد یا توسط شما لغو شده است. برای بررسی وضعیت سفارش به حساب خود مراجعه کنید.",
          )
        }}
      </p>
      <div class="result-reference" v-if="order">
        {{ $t("شماره سفارش") }} <b>{{ order }}</b>
      </div>
      <div class="result-actions">
        <RouterLink to="/account/orders" class="btn btn-primary"
          >{{ $t("مشاهده سفارش\u200cها") }} <ArrowLeft /></RouterLink
        ><RouterLink to="/products" class="btn btn-outline">{{
          $t("بازگشت به محصولات")
        }}</RouterLink>
      </div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, onMounted } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-vue-next";
const route = useRoute();
onMounted(() => sessionStorage.removeItem("rayler.cart.checkout.idempotency"));
const result = computed(() => String(route.params.result));
const order = computed(() => String(route.query.order || ""));
</script>
