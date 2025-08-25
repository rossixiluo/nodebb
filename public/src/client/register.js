'use strict';


define('forum/register', [
	'translator', 'slugify', 'api', 'bootbox', 'forum/login', 'zxcvbn', 'jquery-form',
], function (translator, slugify, api, bootbox, Login, zxcvbn) {
	const Register = {};
	let validationError = false;
	const successIcon = '';

	Register.init = function () {
		const username = $('#username');
		const password = $('#password');
		const password_confirm = $('#password-confirm');
		const register = $('#register');
		
		// Residential info fields
		const phase = $('#phase');
		const building = $('#building');
		const room = $('#room');

		handleLanguageOverride();
		initResidentialValidation();

		$('#content #noscript').val('false');

		const query = utils.params();
		if (query.token) {
			$('#token').val(query.token);
		}

		// Update the "others can mention you via" text
		username.on('keyup', function () {
			$('#yourUsername').text(this.value.length > 0 ? slugify(this.value) : 'username');
		});

		username.on('blur', function () {
			if (username.val().length) {
				validateUsername(username.val());
			}
		});

		password.on('blur', function () {
			if (password.val().length) {
				validatePassword(password.val(), password_confirm.val());
			}
		});

		password_confirm.on('blur', function () {
			if (password_confirm.val().length) {
				validatePasswordConfirm(password.val(), password_confirm.val());
			}
		});

		function validateForm(callback) {
			validationError = false;
			$('[aria-invalid="true"]').removeAttr('aria-invalid');

			validatePassword(password.val(), password_confirm.val());
			validatePasswordConfirm(password.val(), password_confirm.val());
			validateResidentialInfo();
			validateUsername(username.val(), callback);
		}

		// Guard against caps lock
		Login.capsLockCheck(document.querySelector('#password'), document.querySelector('#caps-lock-warning'));

		register.on('click', function (e) {
			const registerBtn = $(this);
			const errorEl = $('#register-error-notify');

			errorEl.addClass('hidden');
			e.preventDefault();
			validateForm(function () {
				if (validationError) {
					return;
				}

				registerBtn.addClass('disabled');

				registerBtn.parents('form').ajaxSubmit({
					headers: {
						'x-csrf-token': config.csrf_token,
					},
					success: function (data) {
						registerBtn.removeClass('disabled');
						if (!data) {
							return;
						}
						if (data.next) {
							const pathname = utils.urlToLocation(data.next).pathname;

							const params = utils.params({ url: data.next });
							params.registered = true;
							const qs = $.param(params);

							window.location.href = pathname + '?' + qs;
						} else if (data.message) {
							translator.translate(data.message, function (msg) {
								bootbox.alert(msg);
								ajaxify.go('/');
							});
						}
					},
					error: function (data) {
						translator.translate(data.responseText, config.defaultLang, function (translated) {
							if (data.status === 403 && data.responseText === 'Forbidden') {
								window.location.href = config.relative_path + '/register?error=csrf-invalid';
							} else {
								errorEl.find('p').text(translated);
								errorEl.removeClass('hidden');
								registerBtn.removeClass('disabled');
							}
						});
					},
				});
			});
		});

		// Set initial focus
		$('#username').trigger('focus');
	};

	function validateUsername(username, callback) {
		callback = callback || function () {};

		const username_notify = $('#username-notify');
		username_notify.text('');
		const usernameInput = $('#username');
		const userslug = slugify(username);
		if (username.length < ajaxify.data.minimumUsernameLength || userslug.length < ajaxify.data.minimumUsernameLength) {
			showError(usernameInput, username_notify, '[[error:username-too-short]]');
		} else if (username.length > ajaxify.data.maximumUsernameLength) {
			showError(usernameInput, username_notify, '[[error:username-too-long]]');
		} else if (!utils.isUserNameValid(username) || !userslug) {
			showError(usernameInput, username_notify, '[[error:invalid-username]]');
		} else {
			Promise.allSettled([
				api.head(`/users/bySlug/${userslug}`, {}),
				api.head(`/groups/${username}`, {}),
			]).then((results) => {
				if (results.every(obj => obj.status === 'rejected')) {
					showSuccess(usernameInput, username_notify, successIcon);
				} else {
					showError(usernameInput, username_notify, '[[error:username-taken]]');
				}

				callback();
			});
		}
	}

	function validatePassword(password, password_confirm) {
		const passwordInput = $('#password');
		const password_notify = $('#password-notify');
		const password_confirm_notify = $('#password-confirm-notify');
		password_notify.text('');
		password_confirm_notify.text('');
		try {
			utils.assertPasswordValidity(password, zxcvbn);

			if (password === $('#username').val()) {
				throw new Error('[[user:password-same-as-username]]');
			}

			showSuccess(passwordInput, password_notify, successIcon);
		} catch (err) {
			showError(passwordInput, password_notify, err.message);
		}

		if (password !== password_confirm && password_confirm !== '') {
			showError(passwordInput, password_confirm_notify, '[[user:change-password-error-match]]');
		}
	}

	function validatePasswordConfirm(password, password_confirm) {
		const passwordConfirmInput = $('#password-confirm');
		const password_notify = $('#password-notify');
		const password_confirm_notify = $('#password-confirm-notify');
		password_confirm_notify.text('');
		if (!password || password_notify.hasClass('alert-error')) {
			return;
		}

		if (password !== password_confirm) {
			showError(passwordConfirmInput, password_confirm_notify, '[[user:change-password-error-match]]');
		} else {
			showSuccess(passwordConfirmInput, password_confirm_notify, successIcon);
		}
	}

	function showError(input, element, msg) {
		translator.translate(msg, function (msg) {
			input.attr('aria-invalid', 'true');
			element.html(msg);
			element.parent()
				.removeClass('register-success')
				.addClass('register-danger');
			element.show();
		});
		validationError = true;
	}

	function showSuccess(input, element, msg) {
		translator.translate(msg, function (msg) {
			input.removeAttr('aria-invalid');
			element.html(msg);
			element.parent()
				.removeClass('register-danger')
				.addClass('register-success');
			element.show();
		});
	}

	function handleLanguageOverride() {
		if (!app.user.uid && config.defaultLang !== config.userLang) {
			const formEl = $('[component="register/local"]');
			const langEl = $('<input type="hidden" name="userLang" value="' + config.userLang + '" />');

			formEl.append(langEl);
		}
	}

	function initResidentialValidation() {
		const phase = $('#phase');
		const building = $('#building');
		const room = $('#room');
		const addressPreview = $('#address-preview');

		// Real-time address preview update
		function updateAddressPreview() {
			const phaseVal = phase.val();
			const buildingVal = building.val();
			const roomVal = room.val();

			if (phaseVal && buildingVal && roomVal) {
				const address = generateAddress(phaseVal, buildingVal, roomVal);
				addressPreview.text(address).removeClass('text-muted').addClass('text-primary');
			} else {
				addressPreview.text('请选择房间信息 / Please select room information').removeClass('text-primary').addClass('text-muted');
			}
		}

		// Event listeners for real-time updates
		phase.on('change', updateAddressPreview);
		building.on('input change', updateAddressPreview);
		room.on('input change', updateAddressPreview);

		// Validation on blur
		building.on('blur', function() {
			validateBuilding($(this).val());
		});

		room.on('blur', function() {
			validateRoom($(this).val());
		});
	}

	function generateAddress(phase, building, room) {
		// Format: Phase-Building-Room (e.g., 3-07-0301)
		const paddedBuilding = String(building).padStart(2, '0');
		const paddedRoom = String(room).padStart(4, '0');
		return `${phase}-${paddedBuilding}-${paddedRoom}`;
	}

	function validateResidentialInfo() {
		const phase = $('#phase').val();
		const building = $('#building').val();
		const room = $('#room').val();

		// Validate phase
		if (!phase || !['1', '2', '3'].includes(phase)) {
			showError($('#phase'), $('#phase-notify'), '请选择有效的期数 (1-3) / Please select a valid phase (1-3)');
			return false;
		}

		// Validate building
		if (!validateBuilding(building)) {
			return false;
		}

		// Validate room
		if (!validateRoom(room)) {
			return false;
		}

		return true;
	}

	function validateBuilding(building) {
		const buildingInput = $('#building');
		const buildingNotify = $('#building-notify');
		buildingNotify.text('');

		const buildingNum = parseInt(building);
		if (!building || isNaN(buildingNum) || buildingNum < 1 || buildingNum > 40) {
			showError(buildingInput, buildingNotify, '号楼必须在1-40范围内 / Building must be between 1-40');
			return false;
		}

		showSuccess(buildingInput, buildingNotify, '');
		return true;
	}

	function validateRoom(room) {
		const roomInput = $('#room');
		const roomNotify = $('#room-notify');
		roomNotify.text('');

		const roomNum = parseInt(room);
		if (!room || isNaN(roomNum) || roomNum < 101 || roomNum > 3204) {
			showError(roomInput, roomNotify, '室号必须在101-3204范围内 / Room must be between 101-3204');
			return false;
		}

		// Additional validation for room number format
		const roomStr = String(roomNum);
		if (roomStr.length < 3 || roomStr.length > 4) {
			showError(roomInput, roomNotify, '室号格式不正确 / Invalid room number format');
			return false;
		}

		// Check if it's a valid room number (starts with floor number)
		const floor = parseInt(roomStr.substring(0, roomStr.length - 2));
		if (floor < 1 || floor > 32) {
			showError(roomInput, roomNotify, '楼层必须在1-32范围内 / Floor must be between 1-32');
			return false;
		}

		showSuccess(roomInput, roomNotify, '');
		return true;
	}

	return Register;
});
