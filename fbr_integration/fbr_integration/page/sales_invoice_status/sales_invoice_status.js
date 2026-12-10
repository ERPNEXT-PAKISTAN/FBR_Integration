frappe.pages["sales-invoice-status"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: "", single_column: true });
	$(wrapper).addClass("fbr-sis-shell").find(".page-head").hide();
	$(wrapper).find(".layout-main-section").css({ padding: 0, maxWidth: "none" });
	page.body.html(`
		<div class="fbr-sis">
			<header class="sis-header">
				<div class="sis-heading">
					<div class="sis-breadcrumb"><span>FBR Integration</span><i>/</i><span>Sales</span></div>
					<div class="sis-title-row"><div><h1>Sales Invoices</h1><p>Invoice workflow and FBR posting overview</p></div><button class="sis-new"><span>＋</span> New Sales Invoice</button></div>
				</div>
			</header>
			<section class="sis-kpis" aria-label="Invoice status summary">
				<button class="sis-kpi active" data-filter="all"><span class="sis-kpi-label">All invoices</span><strong data-count="total">—</strong><small>Current search and date scope</small></button>
				<button class="sis-kpi" data-filter="draft"><span class="sis-kpi-label">Draft</span><strong data-count="draft">—</strong><small>Not submitted in ERPNext</small></button>
				<button class="sis-kpi" data-filter="submitted"><span class="sis-kpi-label">Submitted</span><strong data-count="submitted">—</strong><small>Posted in ERPNext</small></button>
				<button class="sis-kpi sis-kpi-success" data-filter="fbr-success"><span class="sis-kpi-label">FBR accepted</span><strong data-count="fbr_success">—</strong><small>FBR invoice number issued</small></button>
				<button class="sis-kpi sis-kpi-warning" data-filter="fbr-pending"><span class="sis-kpi-label">FBR pending</span><strong data-count="fbr_pending">—</strong><small>Submitted, awaiting FBR</small></button>
				<button class="sis-kpi sis-kpi-danger" data-filter="fbr-failed"><span class="sis-kpi-label">FBR failed</span><strong data-count="fbr_failed">—</strong><small>Requires review</small></button>
			</section>
			<section class="sis-panel">
				<div class="sis-toolbar">
					<div class="sis-search-wrap"><span aria-hidden="true">⌕</span><input class="sis-search" type="search" placeholder="Search invoice, customer, or FBR number" aria-label="Search invoices"></div>
					<select class="sis-company" aria-label="Company"><option value="">All Companies</option></select>
					<select class="sis-docstatus" aria-label="ERP invoice status"><option value="All">All ERP statuses</option><option value="0">Draft</option><option value="1">Submitted</option><option value="2">Cancelled</option></select>
					<select class="sis-fbrstatus" aria-label="FBR status"><option value="All">All FBR statuses</option><option value="Successful">Accepted</option><option value="Pending">Pending</option><option value="Failed">Failed</option></select>
					<div class="sis-date-filter"><input class="sis-from" type="date" aria-label="From date" title="From date"><span>to</span><input class="sis-to" type="date" aria-label="To date" title="To date"></div>
					<button class="sis-refresh" aria-label="Refresh invoices" title="Refresh">↻</button>
				</div>
				<div class="sis-list-head"><div><strong class="sis-view-title">Invoice register</strong><span class="sis-result-count">Loading invoices…</span></div><div class="sis-view-switch" role="tablist" aria-label="Invoice views"><button class="active" data-view="table" role="tab" aria-selected="true">☷ Table</button><button data-view="charts" role="tab" aria-selected="false">▥ Charts</button></div></div>
				<div class="sis-table-view">
					<div class="sis-table-wrap"><table class="sis-table"><thead><tr><th>Invoice</th><th>Customer</th><th>Company</th><th>ERP status</th><th>Payment</th><th>FBR status</th><th>FBR invoice number</th><th class="sis-right">Total</th><th></th></tr></thead><tbody class="sis-rows"></tbody></table></div>
					<div class="sis-empty" hidden><div class="sis-empty-icon">⌕</div><strong>No invoices found</strong><span>Try changing your filters or search terms.</span></div>
					<div class="sis-list-foot"><span class="sis-range"></span><button class="sis-load-more" hidden>Load more</button></div>
				</div>
				<div class="sis-chart-view" hidden>
					<div class="sis-chart-grid">
						<section class="sis-chart-card sis-chart-wide"><div class="sis-chart-title"><strong>Monthly invoice volume</strong><span>Submitted, draft, and cancelled invoices by posting month · latest 12 months by default</span></div><div id="sis_monthly_chart" class="sis-chart"></div></section>
						<section class="sis-chart-card"><div class="sis-chart-title"><strong>ERP invoice lifecycle</strong><span>Draft, submitted, and cancelled invoices in the current scope</span></div><div id="sis_erp_chart" class="sis-chart sis-chart-donut"></div></section>
						<section class="sis-chart-card"><div class="sis-chart-title"><strong>FBR submission health</strong><span>Accepted, pending, failed, and other submitted invoices</span></div><div id="sis_fbr_chart" class="sis-chart sis-chart-donut"></div></section>
						<section class="sis-chart-card"><div class="sis-chart-title"><strong>Payment status</strong><span>Submitted invoices grouped by collection state</span></div><div id="sis_payment_chart" class="sis-chart sis-chart-donut"></div></section>
					</div>
				</div>
			</section>
			<div class="sis-toast" role="status" aria-live="polite"></div>
		</div>`);

	const root = $(page.body);
	const api = "fbr_integration.fbr_integration.page.sales_invoice_status.sales_invoice_status.get_sales_invoice_status_data";
	const state = { start: 0, rows: [], hasMore: false, loading: false, debounce: null, quickFilter: "all", view: "table", charts: null };

	function escapeHTML(value) {
		return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
	}

	function currency(value, code) {
		const amount = Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
		return `${escapeHTML(code || "PKR")} ${amount}`;
	}

	function erpStatus(row) {
		if (Number(row.docstatus) === 0) return { label: "Draft", key: "draft" };
		if (Number(row.docstatus) === 2) return { label: "Cancelled", key: "cancelled" };
		return { label: "Submitted", key: "submitted" };
	}

	function fbrStatus(row) {
		const number = (row.custom_fbr_invoice_no || "").trim();
		const error = (row.custom_fbr_invoice_error || "").trim();
		if (number) return { label: "Accepted", key: "success", detail: row.custom_fbr_invoice_status || "FBR invoice number issued" };
		if (error) return { label: "Failed", key: "failed", detail: error };
		if (Number(row.docstatus) === 1) return { label: "Pending", key: "pending", detail: row.custom_fbr_invoice_status || "Not yet sent to FBR" };
		return { label: "Not sent", key: "neutral", detail: row.custom_fbr_invoice_status || "Available after submission" };
	}

	function paymentStatus(row) {
		if (Number(row.docstatus) === 0) return { label: "Unbilled", key: "neutral" };
		if (Number(row.docstatus) === 2) return { label: "Cancelled", key: "cancelled" };
		const label = String(row.status || "Unpaid");
		const key = label.toLowerCase().replace(/[^a-z]+/g, "-");
		return { label, key: ["paid", "unpaid", "partly-paid", "overdue", "return"].includes(key) ? key : "neutral" };
	}

	function renderRow(row) {
		const invoiceStatus = erpStatus(row);
		const payment = paymentStatus(row);
		const fbr = fbrStatus(row);
		const customer = row.customer_name || row.customer || "—";
		const invoiceMeta = [row.posting_date, row.due_date ? `Due ${row.due_date}` : ""].filter(Boolean).join(" · ");
		const fbrNumber = row.custom_fbr_invoice_no || "—";
		const fbrError = fbr.key === "failed" ? `<small class="sis-row-error" title="${escapeHTML(fbr.detail)}">${escapeHTML(fbr.detail)}</small>` : "";
		return `<tr data-name="${escapeHTML(row.name)}">
			<td><a href="#" class="sis-invoice-link">${escapeHTML(row.name)}</a><small>${escapeHTML(invoiceMeta)}</small></td>
			<td><span class="sis-primary-text">${escapeHTML(customer)}</span><small>${escapeHTML(row.customer || "")}</small></td>
			<td>${escapeHTML(row.company || "—")}</td>
			<td><span class="sis-badge sis-erp-${invoiceStatus.key}"><i></i>${invoiceStatus.label}</span></td>
			<td><span class="sis-badge sis-pay-${payment.key}"><i></i>${escapeHTML(payment.label)}</span></td>
			<td><span class="sis-badge sis-fbr-${fbr.key}" title="${escapeHTML(fbr.detail)}"><i></i>${fbr.label}</span>${fbrError}</td>
			<td><span class="sis-mono">${escapeHTML(fbrNumber)}</span></td>
			<td class="sis-right"><strong>${currency(row.grand_total, row.currency)}</strong><small>Due ${currency(row.outstanding_amount, row.currency)}</small></td>
			<td><button class="sis-row-open" title="Open in ERPNext" aria-label="Open ${escapeHTML(row.name)}">↗</button></td>
		</tr>`;
	}

	function applySummary(summary) {
		Object.keys(summary || {}).forEach((key) => {
			const target = root.find(`[data-count="${key}"]`);
			if (target.length) target.text(Number(summary[key] || 0).toLocaleString());
		});
	}

	function drawChart(selector, config, emptyMessage) {
		const node = root.find(selector)[0];
		if (!node) return;
		node.innerHTML = "";
		const values = (config.data?.datasets || []).flatMap((dataset) => dataset.values || []);
		if (!values.length || values.every((value) => Number(value || 0) === 0)) {
			node.innerHTML = `<div class="sis-chart-empty">${escapeHTML(emptyMessage)}</div>`;
			return;
		}
		if (typeof frappe.Chart === "undefined") {
			node.innerHTML = '<div class="sis-chart-empty">Charts are unavailable in this Desk session.</div>';
			return;
		}
		try {
			new frappe.Chart(node, config);
		} catch (error) {
			console.error("Could not render Sales Invoice Status chart", error);
			node.innerHTML = '<div class="sis-chart-empty">Unable to render this chart.</div>';
		}
	}

	function renderCharts(charts) {
		if (!charts || state.view !== "charts") return;
		drawChart("#sis_monthly_chart", {
			type: "bar", height: 270, showLegend: 1,
			colors: ["#714b67", "#b79bad", "#d6d2d5"],
			data: { labels: charts.monthly_invoices?.labels || [], datasets: charts.monthly_invoices?.datasets || [] },
			barOptions: { spaceRatio: 0.38 },
			axisOptions: { xAxisMode: "tick", yAxisMode: "span", xIsSeries: 1 },
		}, "No invoice activity in this date scope.");
		drawChart("#sis_erp_chart", {
			type: "pie", height: 245, showLegend: 1,
			colors: ["#9b8d98", "#714b67", "#d6d2d5"],
			data: { labels: charts.erp_status?.labels || [], datasets: [{ values: charts.erp_status?.values || [] }] },
		}, "No invoices in this scope.");
		drawChart("#sis_fbr_chart", {
			type: "pie", height: 245, showLegend: 1,
			colors: ["#18864b", "#d29433", "#c44242", "#b6b1b6"],
			data: { labels: charts.fbr_status?.labels || [], datasets: [{ values: charts.fbr_status?.values || [] }] },
		}, "No submitted invoices in this scope.");
		drawChart("#sis_payment_chart", {
			type: "pie", height: 245, showLegend: 1,
			colors: ["#18864b", "#4f82b5", "#d29433", "#c44242", "#b6b1b6"],
			data: { labels: charts.payment_status?.labels || [], datasets: [{ values: charts.payment_status?.values || [] }] },
		}, "No submitted invoices in this scope.");
	}

	function setView(view) {
		state.view = view === "charts" ? "charts" : "table";
		const showingCharts = state.view === "charts";
		root.find(".sis-table-view").prop("hidden", showingCharts);
		root.find(".sis-chart-view").prop("hidden", !showingCharts);
		root.find(".sis-view-title").text(showingCharts ? "Sales and status analysis" : "Invoice register");
		root.find(".sis-view-switch button").each(function () {
			const active = $(this).data("view") === state.view;
			$(this).toggleClass("active", active).attr("aria-selected", active ? "true" : "false");
		});
		if (showingCharts && state.charts) renderCharts(state.charts);
	}

	function activeFilters() {
		const filter = { search: root.find(".sis-search").val() || "", company: root.find(".sis-company").val() || "", from_date: root.find(".sis-from").val() || "", to_date: root.find(".sis-to").val() || "" };
		if (state.quickFilter === "draft") filter.docstatus = "0";
		if (state.quickFilter === "submitted") filter.docstatus = "1";
		if (state.quickFilter === "fbr-success") filter.fbr_status = "Successful";
		if (state.quickFilter === "fbr-pending") filter.fbr_status = "Pending";
		if (state.quickFilter === "fbr-failed") filter.fbr_status = "Failed";
		if (state.quickFilter === "all") {
			filter.docstatus = root.find(".sis-docstatus").val() || "All";
			filter.fbr_status = root.find(".sis-fbrstatus").val() || "All";
		}
		return filter;
	}

	function refresh(append = false) {
		if (state.loading) return;
		state.loading = true;
		if (!append) {
			state.start = 0;
			state.rows = [];
			root.find(".sis-rows").empty();
			root.find(".sis-result-count").text("Loading invoices…");
		}
		const args = Object.assign(activeFilters(), { start: state.start, page_length: 50 });
		frappe.call({
			method: api,
			args,
			callback(response) {
				state.loading = false;
				if (!response.message) return;
				const data = response.message;
				state.charts = data.charts || null;
				state.rows = append ? state.rows.concat(data.rows || []) : (data.rows || []);
				state.hasMore = !!data.has_more;
				state.start = state.rows.length;
				applySummary(data.summary || {});
				renderCharts(state.charts);
				root.find(".sis-rows").html(state.rows.map(renderRow).join(""));
				const resultLabel = `${Number(data.matching_count || 0).toLocaleString()} invoice${Number(data.matching_count || 0) === 1 ? "" : "s"}`;
				root.find(".sis-result-count").text(resultLabel);
				root.find(".sis-range").text(state.rows.length ? `Showing 1–${state.rows.length} of ${Number(data.matching_count || 0).toLocaleString()}` : "");
				root.find(".sis-empty").prop("hidden", state.rows.length > 0);
				root.find(".sis-table-wrap").toggle(state.rows.length > 0);
				root.find(".sis-load-more").prop("hidden", !state.hasMore).text(state.loading ? "Loading…" : "Load more");
			},
			error() {
				state.loading = false;
				root.find(".sis-result-count").text("Could not load invoices");
				frappe.show_alert({ message: "Unable to load Sales Invoice statuses. Check your Sales Invoice read permission.", indicator: "red" });
			},
		});
	}

	function scheduleRefresh() {
		clearTimeout(state.debounce);
		state.debounce = setTimeout(() => refresh(false), 250);
	}

	function loadCompanies() {
		frappe.db.get_list("Company", { fields: ["name"], order_by: "name asc", page_length: 500 }).then((companies) => {
			(companies || []).forEach((company) => root.find(".sis-company").append(new Option(company.name, company.name)));
		}).catch(() => {});
	}

	root.on("click", ".sis-new", () => frappe.set_route("sales-invoice-entry"));
	root.on("click", ".sis-view-switch button", function () { setView($(this).data("view")); });
	root.on("click", ".sis-refresh", () => refresh(false));
	root.on("click", ".sis-load-more", () => { if (state.hasMore) refresh(true); });
	root.on("click", ".sis-kpi", function () {
		state.quickFilter = $(this).data("filter") || "all";
		root.find(".sis-kpi").removeClass("active");
		$(this).addClass("active");
		if (state.quickFilter === "all") {
			root.find(".sis-docstatus").val("All");
			root.find(".sis-fbrstatus").val("All");
		}
		refresh(false);
	});
	root.on("change", ".sis-company,.sis-docstatus,.sis-fbrstatus,.sis-from,.sis-to", function () {
		state.quickFilter = "all";
		root.find(".sis-kpi").removeClass("active").filter('[data-filter="all"]').addClass("active");
		refresh(false);
	});
	root.on("input", ".sis-search", scheduleRefresh);
	root.on("keydown", ".sis-search", (event) => { if (event.key === "Enter") refresh(false); });
	root.on("click", ".sis-invoice-link,.sis-row-open", function (event) {
		event.preventDefault();
		const name = $(this).closest("tr").data("name");
		if (name) frappe.set_route("Form", "Sales Invoice", name);
	});

	loadCompanies();
	refresh(false);
};
