<div data-widget-area="header">
	{{{each widgets.header}}}
	{{widgets.header.html}}
	{{{end}}}
</div>
<div class="row register flex-fill">
	<div class="d-flex flex-column gap-2 {{{ if widgets.sidebar.length }}}col-lg-9 col-sm-12{{{ else }}}col-lg-12{{{ end }}}">
		<h2 class="tracking-tight fw-semibold text-center">[[global:register]]</h2>
		<div class="row justify-content-center gap-5">

			<div class="col-12 col-md-5 col-lg-3 px-md-0">
				<div class="register-block">
					<form component="register/local" class="d-flex flex-column gap-3" role="form" action="{config.relative_path}/register" method="post">
						<div class="mb-2 d-flex flex-column gap-2">
							<label for="username">[[register:username]]</label>
							<div class="d-flex flex-column">
								<input class="form-control" type="text" placeholder="[[register:username-placeholder]]" name="username" id="username" autocorrect="off" autocapitalize="off" autocomplete="nickname" aria-required="true" aria-describedby="username-notify"/>
								<span class="register-feedback text-xs text-danger" id="username-notify" aria-live="polite"></span>
								<span class="form-text text-xs">[[register:help.username-restrictions, {minimumUsernameLength}, {maximumUsernameLength}]]</span>
							</div>
						</div>

						<div class="mb-2 d-flex flex-column gap-2">
							<label for="password">[[register:password]]</label>
							<div class="d-flex flex-column">
								<input class="form-control" type="password" placeholder="[[register:password-placeholder]]" name="password" id="password" autocomplete="new-password" autocapitalize="off" aria-required="true" aria-describedby="password-notify"/>
								<span class="register-feedback text-xs text-danger" id="password-notify" aria-live="polite"></span>
								<span class="form-text text-xs">[[register:help.minimum-password-length, {minimumPasswordLength}]]</span>
								<p id="caps-lock-warning" class="text-danger hidden">
									<i class="fa fa-exclamation-triangle"></i> [[login:caps-lock-enabled]]
								</p>
							</div>
						</div>

						<div class="mb-2 d-flex flex-column gap-2">
							<label for="password-confirm">[[register:confirm-password]]</label>
							<div>
								<input class="form-control" type="password" placeholder="[[register:confirm-password-placeholder]]" name="password-confirm" id="password-confirm" autocomplete="new-password" autocapitalize="off" aria-required="true" aria-describedby="password-confirm-notify"/>
								<span class="register-feedback text-xs text-danger" id="password-confirm-notify" aria-live="polite"></span>
							</div>
						</div>

						<!-- Residential Info Section / 业主信息 -->
						<div class="mb-3">
							<h5 class="mb-3 text-primary">
								<i class="fa fa-home me-2"></i>
								[[register:residential-info]] / 业主信息
							</h5>
							
							<div class="row g-2">
								<!-- Phase / 期 -->
								<div class="col-4">
									<label for="phase" class="form-label text-sm">[[register:phase]] / 期</label>
									<select class="form-select form-select-sm" name="phase" id="phase" required>
										<option value="">选择期数</option>
										<option value="1">1期</option>
										<option value="2">2期</option>
										<option value="3">3期</option>
									</select>
									<span class="register-feedback text-xs text-danger" id="phase-notify" aria-live="polite"></span>
								</div>
								
								<!-- Building / 号楼 -->
								<div class="col-4">
									<label for="building" class="form-label text-sm">[[register:building]] / 号楼</label>
									<input type="number" class="form-control form-control-sm" name="building" id="building" 
										   min="1" max="40" placeholder="1-40" required aria-describedby="building-notify">
									<span class="register-feedback text-xs text-danger" id="building-notify" aria-live="polite"></span>
								</div>
								
								<!-- Room Number / 室 -->
								<div class="col-4">
									<label for="room" class="form-label text-sm">[[register:room]] / 室</label>
									<input type="number" class="form-control form-control-sm" name="room" id="room" 
										   min="101" max="3204" placeholder="101-3204" required aria-describedby="room-notify">
									<span class="register-feedback text-xs text-danger" id="room-notify" aria-live="polite"></span>
								</div>
							</div>
							
							<!-- Address Preview -->
							<div class="mt-2">
								<small class="text-muted">
									<i class="fa fa-info-circle me-1"></i>
									[[register:address-preview]] / 地址预览: <span id="address-preview" class="fw-bold text-primary">请选择房间信息</span>
								</small>
							</div>
							
							<div class="form-text text-xs mt-1">
								[[register:residential-info-help]] / 请准确填写您的房间信息，管理员将根据此信息验证您的业主身份
							</div>
						</div>

						{{{ each regFormEntry }}}
						<div class="mb-2 regFormEntry d-flex flex-column gap-2 {./styleName}">
							<label for="{./inputId}">{./label}</label>
							<div>{{./html}}</div>
						</div>
						{{{ end }}}

						<button class="btn btn-primary" id="register" type="submit">[[register:register-now-button]]</button>

						<div class="alert alert-danger{{{ if !error }}} hidden{{{ end }}}" id="register-error-notify" role="alert" aria-atomic="true">
							<strong>[[error:registration-error]]</strong>
							<p class="mb-0">{error}</p>
						</div>

						<hr/>

						<span class="text-sm">[[register:already-have-account]]</span>
						<a class="btn btn-outline-light text-body" href="{config.relative_path}/login">[[global:login]]</a>

						<input id="token" type="hidden" name="token" value="" />
						<input id="noscript" type="hidden" name="noscript" value="true" />
						<input type="hidden" name="_csrf" value="{config.csrf_token}" />
					</form>
				</div>
			</div>

			{{{ if alternate_logins }}}
			<div class="col-12 col-md-5 col-lg-3 px-md-0">
				<div class="alt-register-block d-flex flex-column gap-2">
					<label>[[register:alternative-registration]]</label>
					<ul class="alt-logins list-unstyled">
						{{{ each authentication }}}
						<li class="{./name} mb-2">
							<a class="btn btn-outline-light d-flex align-items-center" rel="nofollow noopener noreferrer" target="_top" href="{config.relative_path}{./url}">
								{{{ if ./icons.svg }}}
								{./icons.svg}
								{{{ else }}}
								<i class="flex-shrink-0 {./icons.normal}" style="color:{./color};"></i>
								{{{ end }}}
								{{{ if ./labels.register }}}
								<div class="flex-grow-1 text-body text-sm">{./labels.register}</div>
								{{{ end }}}
							</a>
						</li>
						{{{ end }}}
					</ul>
				</div>
			</div>
			{{{ end }}}
		</div>
	</div>
	<div data-widget-area="sidebar" class="col-lg-3 col-sm-12 {{{ if !widgets.sidebar.length }}}hidden{{{ end }}}">
		{{{each widgets.sidebar}}}
		{{widgets.sidebar.html}}
		{{{end}}}
	</div>
</div>
<div data-widget-area="footer">
	{{{each widgets.footer}}}
	{{widgets.footer.html}}
	{{{end}}}
</div>