using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyHub.Api.Contracts;
using PropertyHub.Api.Data;
using PropertyHub.Api.Services;

namespace PropertyHub.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _tokens;

    public AuthController(AppDbContext db, TokenService tokens)
    {
        _db = db;
        _tokens = tokens;
    }

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user == null || !PasswordService.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Wrong email or password." });

        return Ok(new LoginResponse(_tokens.Create(user), new UserDto(user.Id, user.Email, user.FullName, user.Role, user.OwnerId, user.TenantId)));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserDto>> Me()
    {
        var user = await _db.Users.FindAsync(User.UserId());
        if (user == null) return Unauthorized();
        return Ok(new UserDto(user.Id, user.Email, user.FullName, user.Role, user.OwnerId, user.TenantId));
    }
}
